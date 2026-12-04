import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { pool } from '../src/db.js';
import { makeApp, makeVenue, newTenant, book, TEST_PDF } from './helpers.js';

let app: FastifyInstance;
beforeAll(async () => {
  app = await makeApp();
});
afterAll(async () => {
  await app.close();
  await pool.end();
});

describe('booking numbers', () => {
  it('numbers bookings per business unit and event year', async () => {
    const c = await newTenant(app);
    const x = (await c.post('/business-units', { code: 'X', name: 'CONFX' })).body;
    const n = async (payload: object) => (await book(c, { name: 'b', ...payload })).body.booking_no;
    expect(await n({ event_date: '2026-03-01' })).toBe('W2026001');
    expect(await n({ event_date: '2026-05-01' })).toBe('W2026002');
    expect(await n({ event_date: '2027-01-15' })).toBe('W2027001');
    expect(await n({ event_date: '2026-05-01', business_unit_id: x.id })).toBe('X2026001');
  });
});

describe('flexible event date (Y / M / D)', () => {
  it('keeps a partly known date, fills the full date only when Y, M and D make a real day', async () => {
    const c = await newTenant(app);
    const b = (await book(c, { name: 'Partial', event_y: 2027 })).body;
    expect(b).toMatchObject({ event_y: 2027, event_m: null, event_d: null, event_date: null, booking_no: 'W2027001' });

    // Adding the month keeps the year; the day completes the date.
    expect((await c.patch(`/bookings/${b.id}`, { event_m: 3 })).body).toMatchObject({ event_y: 2027, event_m: 3, event_date: null });
    expect((await c.patch(`/bookings/${b.id}`, { event_d: 14 })).body).toMatchObject({ event_date: '2027-03-14' });

    // A full date from an older client (mobile app) is split into Y / M / D.
    expect((await c.patch(`/bookings/${b.id}`, { event_date: '2027-05-02' })).body).toMatchObject({ event_y: 2027, event_m: 5, event_d: 2 });

    // Clearing the day keeps year and month, and the full date goes.
    expect((await c.patch(`/bookings/${b.id}`, { event_d: null })).body).toMatchObject({ event_y: 2027, event_m: 5, event_d: null, event_date: null });

    // 31 February is refused.
    expect((await c.patch(`/bookings/${b.id}`, { event_m: 2, event_d: 31 })).status).toBe(400);

    // The list's year / month filters use the parts; a year-only contract counts in that year.
    const y = (await book(c, { name: 'Year only', event_y: 2028 })).body;
    const ids = async (q: string) => (await c.get(`/bookings?${q}`)).body.rows?.map((r: any) => r.id) ?? (await c.get(`/bookings?${q}`)).body.map((r: any) => r.id);
    expect(await ids('year=2028')).toEqual([y.id]);
    expect(await ids('year=2027&month=5')).toEqual([b.id]);
  });
});

describe('contract form in four groups (customer comment 2026-12-04)', () => {
  it('works out the payment deadline and aging, and saves payment, commission, share and follow-up with the contract', async () => {
    const c = await newTenant(app);
    // PAYMENT DEADLINE: 4 days before the delivery date; 25 days after it with credit facility.
    const b = (await book(c, {
      name: 'Four groups', event_y: 2026, event_m: 3, event_d: 10, contract_value: 1000, manual_revenue: 1000, manual_cost: 600,
      contact: { first_name: 'Sara', phone: '5555 1234', phone_cc: '+965', mobile2: '501234567', mobile2_cc: '+966', alias: '@sara', category: 'BADU' },
      payment: { paid_on: '2026-01-05', amount: 300, pay_type: 'DEPOSIT', method: 'BANK' },
      followup: { date: '2026-01-07', todo: 'Send the menu' },
      payouts: [{ kind: 'commission', payee_name: 'AM', pct: 0.1 }, { kind: 'share', payee_name: 'Partner', fixed_amount: 50 }],
    })).body;
    expect(b.payment_deadline).toBe('2026-03-06');
    expect(b).toMatchObject({ contact_phone_cc: '+965', contact_mobile2: '501234567', contact_mobile2_cc: '+966', contact_alias: '@sara', contact_category: 'BADU' });
    expect(b.payments).toHaveLength(1);
    expect(b.payments[0]).toMatchObject({ amount: 300, pay_type: 'DEPOSIT', kind: 'deposit' });
    expect(b.activities.find((a: any) => a.subject === 'Send the menu')).toMatchObject({ type: 'followup' });
    // Commission 10% of net profit; the share a fixed 50.
    const comm = b.payouts.find((p: any) => p.kind === 'commission');
    const share = b.payouts.find((p: any) => p.kind === 'share');
    expect(share).toMatchObject({ pct: null, fixed_amount: 50, amount: 50 });
    expect(b.commission).toBe(comm.amount);
    expect(b.shares).toBe(50);

    // Credit facility moves the deadline to 25 days after the event.
    const cf = (await c.patch(`/bookings/${b.id}`, { credit_facility: true })).body;
    expect(cf.payment_deadline).toBe('2026-04-04');

    // Edit: change the commission to an amount, remove the share, record an instalment.
    const edited = (await c.patch(`/bookings/${b.id}`, {
      payouts: [{ id: comm.id, kind: 'commission', payee_name: 'AM', fixed_amount: 20 }, { id: share.id, kind: 'share', remove: true }],
      payment: { paid_on: '2026-02-01', amount: 200, pay_type: 'INSTALMENT', method: 'CASH' },
    })).body;
    expect(edited.payouts).toHaveLength(1);
    expect(edited.payouts[0]).toMatchObject({ pct: null, fixed_amount: 20, amount: 20 });
    expect(edited.payments.map((p: any) => p.pay_type)).toEqual(['DEPOSIT', 'INSTALMENT']);

    // A % and an amount together are refused.
    expect((await c.post(`/bookings/${b.id}/payouts`, { kind: 'share', payee_name: 'X', pct: 0.1, fixed_amount: 5 })).status).toBe(400);
    // A deadline is only known with the full date.
    expect((await book(c, { name: 'Year only', event_y: 2027 })).body.payment_deadline).toBeNull();
  });
});

describe('finance (daily report formulas)', () => {
  it('computes margin, overheads, net profit, commission, shares and outstanding', async () => {
    const c = await newTenant(app);
    const b = (await book(c, { name: 'Gala', status: 'DEF', event_date: '2026-02-01', credit_facility: true })).body;
    await c.post(`/bookings/${b.id}/items`, { description: 'Dinner', quantity: 100, unit_price: 8, unit_cost: 5 });
    await c.post(`/bookings/${b.id}/items`, { description: 'Flowers', quantity: 1, unit_price: 200, unit_cost: 100 });
    await c.post(`/bookings/${b.id}/payouts`, { kind: 'commission', payee_name: 'AM', pct: 0.1 });
    await c.post(`/bookings/${b.id}/payouts`, { kind: 'share', payee_name: 'Partner', pct: 0.5 });

    const d = (await c.get(`/bookings/${b.id}`)).body;
    expect(d.revenue).toBe(1000);
    expect(d.cost).toBe(600);
    expect(d.gross_margin).toBe(400);
    expect(d.margin_pct).toBe(0.4);
    expect(d.fixed_cost).toBe(80); // 20% of GM
    expect(d.cf_cost).toBe(80); // 20% of GM, credit facility
    expect(d.net_profit).toBe(240);
    expect(d.commission).toBe(24);
    expect(d.shares).toBe(108); // 50% of (240 - 24)
    expect(d.payouts.map((p: any) => p.amount).sort()).toEqual([108, 24]);
    expect(d.outstanding).toBe(1000);

    await c.post(`/bookings/${b.id}/payments`, { paid_on: '2026-02-10', amount: 600 });
    expect((await c.get(`/bookings/${b.id}`)).body.outstanding).toBe(400);
    expect((await c.get(`/bookings/${b.id}`)).body.fully_paid_date).toBeNull();
    await c.post(`/bookings/${b.id}/payments`, { paid_on: '2026-02-20', amount: 400 });
    const paid = (await c.get(`/bookings/${b.id}`)).body;
    expect(paid.outstanding).toBe(0);
    expect(paid.fully_paid_date).toBe('2026-02-20');
    // AGING counts from the PAYMENT DEADLINE (2026-12-04): credit facility → event + 25 days = 2026-02-26,
    // so paying in full on 2026-02-20 was on time.
    expect(paid.payment_deadline).toBe('2026-02-26');
    expect(paid.aging_days).toBe(0);
  });

  it('uses manual figures without lines and applies tenant percentages', async () => {
    const c = await newTenant(app);
    await c.patch('/tenant', { fixed_cost_pct: 0.1 });
    const b = (await book(c, {
      name: 'Manual', status: 'DEF', manual_revenue: 500, manual_cost: 300, contract_value: 450,
    })).body;
    expect(b.gross_margin).toBe(200);
    expect(b.fixed_cost).toBe(20);
    expect(b.cf_cost).toBe(0);
    expect(b.net_profit).toBe(180);
    expect(b.diff).toBe(50);
    expect(b.outstanding).toBe(450); // contract value is what the client owes
  });
});

describe('status workflow', () => {
  it('requires reasons, blocks invalid moves and records history', async () => {
    const c = await newTenant(app);
    const b = (await book(c, { name: 'Lead' })).body;
    expect(b.status).toBe('ENQ');
    expect((await c.post(`/bookings/${b.id}/status`, { status: 'LOS' })).status).toBe(400);
    const lost = await c.post(`/bookings/${b.id}/status`, { status: 'LOS', reason: 'BUDGET' });
    expect(lost.body.lost_reason).toBe('BUDGET');
    expect((await c.post(`/bookings/${b.id}/status`, { status: 'DEF' })).status).toBe(400);
    // TEN needs an offer, DEF the signed copy (customer comment 9).
    expect((await c.post(`/bookings/${b.id}/status`, { status: 'TEN' })).status).toBe(400);
    await c.upload(`/bookings/${b.id}/files?kind=offer`, TEST_PDF, 'offer.pdf');
    await c.post(`/bookings/${b.id}/status`, { status: 'TEN' });
    expect((await c.post(`/bookings/${b.id}/status`, { status: 'DEF' })).status).toBe(400);
    await c.upload(`/bookings/${b.id}/files?kind=signed_contract`, TEST_PDF, 'signed.pdf');
    const def = (await c.post(`/bookings/${b.id}/status`, { status: 'DEF' })).body;
    expect(def.history.map((h: any) => h.to_status)).toEqual(['ENQ', 'LOS', 'TEN', 'DEF']);
  });
});

describe('function diary conflicts', () => {
  it('prevents double-booking an exclusive room but allows shareable spaces', async () => {
    const c = await newTenant(app);
    const { ballroom, garden } = await makeVenue(c);
    const first = await book(c, { name: 'First', status: 'DEF', event_date: '2026-06-01', function_space_id: ballroom.id });
    expect(first.status).toBe(201);
    expect(first.body.events).toHaveLength(1);
    expect(first.body.venue_id).toBe(ballroom.venue_id);

    const clash = await book(c, { name: 'Clash', status: 'DEF', event_date: '2026-06-01', function_space_id: ballroom.id });
    expect(clash.status).toBe(409);
    expect(clash.body.details.conflicts[0].booking_no).toBe(first.body.booking_no);

    // Tentative holds are allowed and flagged on the diary, but cannot go definite.
    const ten = (await book(c, { name: 'Tentative', status: 'TEN', event_date: '2026-06-01', function_space_id: ballroom.id })).body;
    expect(ten.conflicts).toHaveLength(1);
    await c.upload(`/bookings/${ten.id}/files?kind=signed_contract`, TEST_PDF, 'signed.pdf');
    expect((await c.post(`/bookings/${ten.id}/status`, { status: 'DEF' })).status).toBe(409);
    // Managers (owner) may force it.
    expect((await c.post(`/bookings/${ten.id}/status`, { status: 'DEF', force: true })).status).toBe(200);

    const g1 = await book(c, { name: 'G1', status: 'DEF', event_date: '2026-06-01', function_space_id: garden.id });
    const g2 = await book(c, { name: 'G2', status: 'DEF', event_date: '2026-06-01', function_space_id: garden.id });
    expect([g1.status, g2.status]).toEqual([201, 201]);

    const diary = (await c.get('/diary?from=2026-06-01&to=2026-06-01')).body;
    expect(diary.spaces).toHaveLength(2);
    // The refused "Clash" stays as an offer (TEN), so three holds overlap in the ballroom.
    expect(diary.events.filter((e: any) => e.function_space_id === ballroom.id && e.overlaps)).toHaveLength(3);
  });

  it('checks conflicts when events are moved on a definite booking', async () => {
    const c = await newTenant(app);
    const { ballroom } = await makeVenue(c);
    await book(c, { name: 'Holder', status: 'DEF', event_date: '2026-07-01', function_space_id: ballroom.id });
    const other = (await book(c, { name: 'Other', status: 'DEF' })).body;
    const clash = await c.post(`/bookings/${other.id}/events`, {
      name: 'Dinner', function_space_id: ballroom.id,
      start_at: '2026-07-01T20:00:00+03:00', end_at: '2026-07-01T22:00:00+03:00',
    });
    expect(clash.status).toBe(409);
    const ok = await c.post(`/bookings/${other.id}/events`, {
      name: 'Lunch', function_space_id: ballroom.id,
      start_at: '2026-07-01T12:00:00+03:00', end_at: '2026-07-01T15:00:00+03:00',
    });
    expect(ok.status).toBe(200);
    const moved = await c.patch(`/booking-events/${ok.body.id}`, { end_at: '2026-07-01T19:00:00+03:00' });
    expect(moved.status).toBe(409);
  });
});

describe('activities and reports', () => {
  it('keeps follow-up dates in sync and reports conversion', async () => {
    const c = await newTenant(app);
    const b = (await book(c, { name: 'Follow me', event_date: '2026-09-09' })).body;
    const act = (await c.post('/activities', {
      booking_id: b.id, type: 'call', subject: 'Call back', due_at: '2026-01-05T10:00:00+03:00',
    })).body;
    expect((await c.get(`/bookings/${b.id}`)).body.next_followup_date).toBe('2026-01-05');
    expect((await c.get('/bookings?followup_due=true')).body.rows).toHaveLength(1);
    await c.post(`/activities/${act.id}/complete`, { outcome: 'Wants a quote' });
    const after = (await c.get(`/bookings/${b.id}`)).body;
    expect(after.next_followup_date).toBeNull();
    expect(after.last_followup_date).not.toBeNull();

    await book(c, { name: 'Won', status: 'DEF', event_date: '2026-09-10', manual_revenue: 1000, manual_cost: 400 });
    const lost = (await book(c, { name: 'Gone', event_date: '2026-09-11' })).body;
    await c.post(`/bookings/${lost.id}/status`, { status: 'LOS', reason: 'PRICE' });

    const dash = (await c.get('/reports/dashboard?year=2026')).body;
    expect(dash.kpis.total).toBe(3);
    expect(dash.kpis.definite).toBe(1);
    expect(dash.kpis.revenue).toBe(1000);
    expect(dash.kpis.conversion_rate).toBeCloseTo(1 / 3);
    expect(dash.kpis.win_rate).toBe(0.5);
    expect(dash.lost_reasons).toEqual([{ code: 'PRICE', reason: 'Price too high', total: 1 }]);
    expect(dash.by_status.map((s: any) => [s.status, s.total])).toEqual(
      [['ENQ', 1], ['TEN', 0], ['DEF', 1], ['LOS', 1], ['CXL', 0]]);
    expect(dash.top_deals[0]).toMatchObject({ name: 'Won', revenue: 1000 });
    expect((await c.get('/bookings?status=LOS&lost_reason=PRICE')).body.rows).toHaveLength(1);
    expect(dash.by_month[8].total).toBe(3);

    // Last year's figures come back alongside for comparison, and the AM filter scopes everything.
    await book(c, { name: 'Last year', status: 'DEF', event_date: '2025-09-10', manual_revenue: 400 });
    const cmp = (await c.get('/reports/dashboard?year=2026')).body;
    expect(cmp.previous.revenue).toBe(400);
    expect(cmp.by_month[8]).toMatchObject({ revenue: 1000, prev_revenue: 400 });
    const me = (await c.get('/auth/me')).body;
    const other = (await c.post('/users', { name: 'Other AM', code: 'OAM', is_active: false })).body;
    expect((await c.get(`/reports/dashboard?year=2026&owner_id=${me.id}`)).body.kpis.total).toBe(3);
    expect((await c.get(`/reports/dashboard?year=2026&owner_id=${other.id}`)).body.kpis.total).toBe(0);

    const xlsx = await app.inject({ method: 'GET', url: '/api/reports/contracts.xlsx?year=2026', headers: { authorization: `Bearer ${c.token}` } });
    expect(xlsx.statusCode).toBe(200);
    expect(xlsx.rawPayload.subarray(0, 2).toString()).toBe('PK');
  });
});
