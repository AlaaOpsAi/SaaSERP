import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { assertCanAssign, authed, can, hasRole, hiddenFields, requireRole, tx } from '../auth.js';
import type { Db } from '../db.js';
import { assertConditions, assertTransition, BLOCKING, findConflicts, nextBookingNo, PAYMENT_SQL, syncStatus, type BookingStatus } from '../lib/booking.js';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors.js';
import { contactName } from '../lib/contact.js';
import { normalizeEventDate, PERIOD_MONTH, PERIOD_YEAR } from '../lib/eventDate.js';
import { redactBooking, stripHidden } from '../lib/fields.js';
import { bookingOf, logChange, writable } from '../lib/guard.js';
import { documentsOf, filesOf } from './documents.js';
import { syncBookingFollowup } from './activities.js';
import { deleteRow, getRow, insertRow, updateRow } from '../lib/sql.js';

const id = z.object({ id: z.string().uuid() });
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const money = z.number().finite();
const status = z.enum(['ENQ', 'TEN', 'DEF', 'LOS', 'CXL']);

const inlineContact = z.object({
  name: z.string().trim().min(1).optional(),
  first_name: z.string().trim().nullish(),
  family_name: z.string().trim().nullish(),
  phone: z.string().trim().nullish(),
  email: z.string().trim().toLowerCase().email().nullish().or(z.literal('').transform(() => null)),
  nationality: z.string().nullish(),
  address: z.string().nullish(),
  social_handle: z.string().nullish(),
  // GROUP 3 · CLIENT DETAILS (customer comment 2026-12-04): two numbers with country codes, ALIAS, CATEGORY.
  phone_cc: z.string().trim().nullish(),
  mobile2: z.string().trim().nullish(),
  mobile2_cc: z.string().trim().nullish(),
  country: z.string().nullish(),
  alias: z.string().nullish(),
  category: z.string().nullish(),
}).refine((c) => c.name || c.first_name, { message: 'Client name is required', path: ['first_name'] });

const bookingFields = z.object({
  name: z.string().trim().min(1).max(200),
  business_unit_id: z.string().uuid(),
  event_type: z.string().nullish(),
  branch: z.string().nullish(),
  design: z.string().nullish(),
  source: z.string().nullish(),
  owner_id: z.string().uuid().nullish(),
  account_id: z.string().uuid().nullish(),
  contact_id: z.string().uuid().nullish(),
  venue_id: z.string().uuid().nullish(),
  function_space_id: z.string().uuid().nullish(),
  hall_text: z.string().nullish(),
  event_date: date.nullish(),
  // Flexible event date (2026-12-02): Y, M and D may each be known alone.
  event_y: z.number().int().min(2000).max(2100).nullish(),
  event_m: z.number().int().min(1).max(12).nullish(),
  event_d: z.number().int().min(1).max(31).nullish(),
  end_date: date.nullish(),
  pax: z.number().int().min(0).nullish(),
  rate: money.nullish(),
  term_days: z.number().int().min(0).nullish(),
  inquiry_date: date,
  decision_due_date: date.nullish(),
  last_followup_date: date.nullish(),
  next_followup_date: date.nullish(),
  followup_notes: z.string().nullish(),
  description: z.string().nullish(),
  lost_reason: z.string().nullish(),
  lost_reason_note: z.string().max(2000).nullish(),
  cancel_reason: z.string().nullish(),
  payment_status: z.enum(['INVOICED', 'TO INVOICE', 'TO PAY', 'REJECTED', 'CANCELED']).nullish(),
  manual_revenue: money.nullish(),
  manual_cost: money.nullish(),
  contract_value: money.nullish(),
  credit_facility: z.boolean(),
  fully_paid_date: date.nullish(),
  currency: z.string().length(3).toUpperCase(),
});

const payTypes = z.enum(['DEPOSIT', 'INSTALMENT', 'FULL']);

const paymentSchema = z.object({
  paid_on: date,
  amount: money.refine((v) => v !== 0, 'Amount cannot be zero'),
  method: z.string().default('BANK'),
  bank_account: z.string().nullish(),
  reference: z.string().nullish(),
  notes: z.string().nullish(),
  pay_type: payTypes.default('INSTALMENT'),
});

/** TEAM COMM / SHARE: a % (0–1) or a fixed amount, never both (customer comment 2026-12-04). */
const payoutFields = z.object({
  kind: z.enum(['commission', 'share']),
  payee_name: z.string().trim().min(1),
  user_id: z.string().uuid().nullish(),
  pct: z.number().min(0).max(1).nullish(),
  fixed_amount: z.number().min(0).nullish(),
  status: z.enum(['pending', 'paid']).default('pending'),
  paid_on: date.nullish(),
});
const oneOf = (p: { pct?: number | null; fixed_amount?: number | null }) => (p.pct == null) !== (p.fixed_amount == null);
const payoutSchema = payoutFields.refine(oneOf, { message: 'Give a % or an amount', path: ['pct'] });

/**
 * What the contract form saves together with the contract (GROUP 2 and GROUP 4):
 * a payment received, the TEAM COMM / SHARE lines and a planned follow-up (LOG ACTIVITY + TODO).
 */
const formExtras = z.object({
  payment: paymentSchema.pick({ paid_on: true, amount: true, method: true, bank_account: true, pay_type: true }).nullish(),
  payouts: z.array(payoutFields.partial({ payee_name: true }).extend({ id: z.string().uuid().optional(), remove: z.boolean().optional() })).optional(),
  followup: z.object({ date, todo: z.string().trim().min(1, 'Write the TODO') }).nullish(),
});

const bookingCreate = bookingFields.partial().extend({
  name: bookingFields.shape.name,
  // Every new lead starts as ENQ (customer comment 9); TEN and DEF come from its offer and signed copy.
  status: z.literal('ENQ', { message: 'New contracts start as Enquiry (ENQ)' }).default('ENQ'),
  contact: inlineContact.optional(),
  force: z.boolean().optional(),
}).merge(formExtras);
const bookingPatch = bookingFields.omit({ business_unit_id: true }).partial().merge(formExtras);

const statusChange = z.object({
  status,
  reason: z.string().trim().min(1).optional(),
  /** LOS: the "specify" text that goes with the lost reason. */
  note: z.string().trim().max(2000).optional(),
  force: z.boolean().optional(),
});

const listQuery = z.object({
  status: z.string().optional(), // comma separated
  year: z.coerce.number().int().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  owner_id: z.string().uuid().optional(),
  source: z.string().optional(),
  event_type: z.string().optional(),
  lost_reason: z.string().optional(),
  venue_id: z.string().uuid().optional(),
  business_unit_id: z.string().uuid().optional(),
  q: z.string().trim().optional(),
  from: date.optional(),
  to: date.optional(),
  followup_due: z.coerce.boolean().optional(),
  signed_missing: z.enum(['true']).optional(),
  sort: z.enum(['event_date', '-event_date', 'inquiry_date', '-inquiry_date', 'booking_no', '-booking_no', '-revenue']).default('-inquiry_date'),
  // The contract list loads a whole year at once and filters / pivots it in the browser.
  limit: z.coerce.number().int().min(1).max(5000).default(200),
  offset: z.coerce.number().int().min(0).default(0),
});

const eventSchema = z.object({
  name: z.string().trim().min(1),
  function_space_id: z.string().uuid().nullish(),
  setup_style: z.string().nullish(),
  start_at: z.string().datetime({ offset: true }),
  end_at: z.string().datetime({ offset: true }),
  expected_pax: z.number().int().min(0).nullish(),
  guaranteed_pax: z.number().int().min(0).nullish(),
  notes: z.string().nullish(),
});

const itemSchema = z.object({
  event_id: z.string().uuid().nullish(),
  category: z.string().min(1).default('F&B'),
  description: z.string().trim().min(1),
  quantity: z.number().finite().default(1),
  unit_price: money.default(0),
  unit_cost: money.default(0),
  sort_order: z.number().int().optional(),
});

const SORTS: Record<string, string> = {
  event_date: 'b.event_y ASC NULLS LAST, b.event_m ASC NULLS LAST, b.event_d ASC NULLS LAST',
  '-event_date': 'b.event_y DESC NULLS LAST, b.event_m DESC NULLS LAST, b.event_d DESC NULLS LAST',
  inquiry_date: 'b.inquiry_date ASC',
  '-inquiry_date': 'b.inquiry_date DESC, b.booking_no DESC',
  booking_no: 'b.booking_no ASC',
  '-booking_no': 'b.booking_no DESC',
  '-revenue': 'f.revenue DESC',
};

/** A confirmed contract whose signed copy has not been uploaded (flagged, never blocked). */
export const SIGNED_MISSING = `b.status = 'DEF' AND NOT EXISTS (SELECT 1 FROM booking_files sf WHERE sf.booking_id = b.id AND sf.kind IN ('signed_contract', 'signed_proposal'))`;

/** Shared SELECT for booking rows with display names and finance figures. */
const BOOKING_SELECT = `
  SELECT b.*, bu.code AS business_unit_code, bu.name AS business_unit_name,
         u.name AS owner_name, u.code AS owner_code,
         c.name AS contact_name, c.phone AS contact_phone, c.email AS contact_email,
         c.customer_no AS customer_no, c.first_name AS contact_first_name, c.family_name AS contact_family_name,
         c.nationality AS contact_nationality, c.address AS contact_address, c.social_handle AS contact_social_handle,
         c.phone_cc AS contact_phone_cc, c.mobile2 AS contact_mobile2, c.mobile2_cc AS contact_mobile2_cc,
         c.country AS contact_country, c.alias AS contact_alias, c.category AS contact_category,
         a.name AS account_name,
         v.name AS venue_name, s.name AS space_name,
         f.revenue, f.cost, f.gross_margin, f.margin_pct, f.diff, f.fixed_cost, f.cf_cost,
         f.net_profit, f.commission, f.shares, f.paid, f.outstanding, f.aging_days,
         -- DIFF CTRL of the daily report: money received less the contract value, for confirmed bookings.
         CASE WHEN b.status IN ('DEF') AND b.contract_value IS NOT NULL THEN f.paid - b.contract_value END AS diff_ctrl,
         -- A confirmed contract without the client's signed copy uploaded.
         (${SIGNED_MISSING}) AS signed_missing,
         ${PAYMENT_SQL} AS payment,
         -- Past the PAYMENT DEADLINE and not fully paid (customer comment 2026-12-04).
         (b.status = 'DEF' AND b.payment_deadline < current_date AND f.paid < coalesce(b.contract_value, f.revenue)) AS overdue,
         -- LAST FOLLOWUP: the latest follow-up registered (it can be a planned one), with its text.
         lf.followup_date AS last_followup_at, lf.followup_text AS last_followup_text,
         (SELECT min(a.due_at) FROM activities a WHERE a.booking_id = b.id AND a.type IN ('meeting', 'site_visit')
            AND a.completed_at IS NULL AND a.due_at >= now()) AS next_meeting_at,
         (SELECT array_agg(a.due_at ORDER BY a.due_at) FROM activities a WHERE a.booking_id = b.id AND a.type IN ('meeting', 'site_visit')) AS meeting_dates,
         (SELECT array_agg(a.due_at ORDER BY a.due_at) FROM activities a WHERE a.booking_id = b.id AND a.type IN ('followup', 'call')) AS followup_dates
  FROM bookings b
  JOIN business_units bu ON bu.id = b.business_unit_id
  JOIN booking_finance f ON f.booking_id = b.id
  LEFT JOIN users u ON u.id = b.owner_id
  LEFT JOIN contacts c ON c.id = b.contact_id
  LEFT JOIN accounts a ON a.id = b.account_id
  LEFT JOIN venues v ON v.id = b.venue_id
  LEFT JOIN function_spaces s ON s.id = b.function_space_id
  LEFT JOIN LATERAL (
    SELECT a.due_at AS followup_date, coalesce(nullif(a.outcome, ''), nullif(a.notes, ''), a.subject) AS followup_text
    FROM activities a WHERE a.booking_id = b.id AND a.type IN ('followup', 'call')
    ORDER BY a.created_at DESC LIMIT 1
  ) lf ON true`;

async function loadBooking(db: Db, bookingId: string) {
  const { rows } = await db.query(`${BOOKING_SELECT} WHERE b.id = $1`, [bookingId]);
  if (!rows[0]) throw notFound('Booking');
  return rows[0];
}

async function bookingDetail(db: Db, bookingId: string) {
  const booking = await loadBooking(db, bookingId);
  // One client per transaction: queries run sequentially.
  const q = async (sql: string) => (await db.query(sql, [bookingId])).rows;
  const events = await q(
    `SELECT e.*, s.name AS space_name, v.name AS venue_name
     FROM booking_events e
     LEFT JOIN function_spaces s ON s.id = e.function_space_id
     LEFT JOIN venues v ON v.id = s.venue_id
     WHERE e.booking_id = $1 ORDER BY e.start_at`,
  );
  const items = await q('SELECT * FROM booking_items WHERE booking_id = $1 ORDER BY sort_order, created_at');
  const activities = await q(
    `SELECT a.*, u.name AS owner_name FROM activities a LEFT JOIN users u ON u.id = a.owner_id
     WHERE a.booking_id = $1 ORDER BY a.due_at`,
  );
  const payments = await q('SELECT * FROM payments WHERE booking_id = $1 ORDER BY paid_on, created_at');
  const payouts = await q('SELECT * FROM booking_payout_amounts WHERE booking_id = $1 ORDER BY kind, created_at');
  const history = await q(
    `SELECT h.*, u.code AS changed_by_code, u.name || coalesce(' (' || u.employee_no || ')', '') AS changed_by_name, ob.name || coalesce(' (' || ob.employee_no || ')', '') AS on_behalf_of_name FROM booking_status_history h
     LEFT JOIN users u ON u.id = h.changed_by LEFT JOIN users ob ON ob.id = h.on_behalf_of
     WHERE h.booking_id = $1 ORDER BY h.changed_at`,
  );
  const log = await q(
    `SELECT l.id, l.action, l.details, l.created_at, u.name || coalesce(' (' || u.employee_no || ')', '') AS actor_name, ob.name || coalesce(' (' || ob.employee_no || ')', '') AS on_behalf_of_name
     FROM booking_log l LEFT JOIN users u ON u.id = l.actor_id LEFT JOIN users ob ON ob.id = l.on_behalf_of
     WHERE l.booking_id = $1 ORDER BY l.created_at`,
  );
  const contract_lines = await q('SELECT * FROM contract_lines WHERE booking_id = $1 ORDER BY sort_order, created_at');
  const annex_lines = await q('SELECT * FROM annex_lines WHERE booking_id = $1 ORDER BY sort_order, created_at');
  const documents = await documentsOf(db, bookingId);
  const files = await filesOf(db, bookingId);
  const conflicts = await findConflicts(db, bookingId);
  // Whether the viewer may change this booking (false under a "view only" delegation).
  const access = (await db.query('SELECT app_can_write(owner_id, created_by) AS can_edit FROM bookings WHERE id = $1', [bookingId])).rows[0];
  return {
    ...booking,
    events,
    items,
    activities,
    payments,
    payouts,
    history,
    log,
    conflicts,
    contract_lines,
    annex_lines,
    documents,
    files,
    can_edit: access.can_edit,
  };
}

async function findOrCreateContact(db: Db, c: z.infer<typeof inlineContact>): Promise<string> {
  if (c.phone) {
    const { rows } = await db.query('SELECT id FROM contacts WHERE phone = $1 LIMIT 1', [c.phone]);
    if (rows[0]) return rows[0].id;
  }
  const row = await insertRow<{ id: string }>(db, 'contacts', { ...c, name: contactName(c) });
  return row.id;
}

async function bookingStatus(db: Db, bookingId: string): Promise<BookingStatus> {
  return (await getRow<{ status: BookingStatus }>(db, 'bookings', bookingId, 'Booking')).status;
}

function canForce(req: FastifyRequest, force?: boolean) {
  return Boolean(force) && hasRole(req, can.manage);
}

/**
 * Save what the contract form sends with the contract: the payment received (money-received right,
 * never by a delegate), TEAM COMM / SHARE (finance right) and the planned follow-up.
 */
async function saveFormExtras(db: Db, req: FastifyRequest, bookingId: string, extras: z.infer<typeof formExtras>) {
  const { payment, payouts, followup } = extras;
  const hidden = hiddenFields(req);
  if (payment) {
    if (hidden.includes('money_received')) throw forbidden('Money received is not available to your role');
    if (payment.amount <= 0) throw badRequest('A payment must be more than zero');
    const ctx = await writable(db, req, bookingId, { money: true });
    await insertRow(db, 'payments', {
      ...payment, kind: payment.pay_type === 'DEPOSIT' ? 'deposit' : 'payment', booking_id: bookingId, created_by: req.user.sub,
    });
    await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
    await logChange(db, req, ctx, 'payment recorded', { amount: payment.amount, paid_on: payment.paid_on, type: payment.pay_type });
  }
  if (payouts?.length) {
    if (!hasRole(req, can.finance) || hidden.includes('finance')) throw forbidden('Commission and shares need the finance right');
    const ctx = await writable(db, req, bookingId, { money: true });
    for (const { id: payoutId, remove, ...p } of payouts) {
      if (payoutId) {
        const current = await getRow<{ booking_id: string; status: string }>(db, 'booking_payouts', payoutId, 'Payout');
        if (current.booking_id !== bookingId) throw badRequest('That line belongs to another contract');
        if (current.status === 'paid') continue; // paid lines stay as they are
        if (remove) {
          await deleteRow(db, 'booking_payouts', payoutId, 'Payout');
          await logChange(db, req, ctx, 'payout removed');
          continue;
        }
        if (!oneOf(p)) throw badRequest('Give a % or an amount');
        await updateRow(db, 'booking_payouts', payoutId, { payee_name: p.payee_name, user_id: p.user_id ?? null, pct: p.pct ?? null, fixed_amount: p.fixed_amount ?? null }, 'Payout');
        await logChange(db, req, ctx, 'payout changed', { payee: p.payee_name });
      } else if (!remove) {
        if (!p.payee_name) throw badRequest('Give the name for each commission or share');
        if (!oneOf(p)) throw badRequest('Give a % or an amount');
        await insertRow(db, 'booking_payouts', { kind: p.kind, payee_name: p.payee_name, user_id: p.user_id ?? null, pct: p.pct ?? null, fixed_amount: p.fixed_amount ?? null, booking_id: bookingId });
        await logChange(db, req, ctx, `${p.kind} added`, { payee: p.payee_name });
      }
    }
  }
  if (followup) {
    const ctx = await writable(db, req, bookingId);
    // LOG ACTIVITY + TODO (answer 10): a follow-up planned for the AM, at 10:00 on that day.
    await db.query(
      `INSERT INTO activities (tenant_id, booking_id, contact_id, owner_id, type, subject, due_at)
       SELECT current_tenant_id(), b.id, b.contact_id, coalesce(b.owner_id, $4), 'followup', $3,
              ($2::date + time '10:00') AT TIME ZONE t.timezone
       FROM bookings b JOIN tenants t ON t.id = b.tenant_id WHERE b.id = $1`,
      [bookingId, followup.date, followup.todo, req.user.sub],
    );
    await logChange(db, req, ctx, 'followup scheduled', { subject: followup.todo });
    await syncBookingFollowup(db, bookingId);
  }
}

export async function bookingRoutes(app: FastifyInstance) {
  const sell = { preHandler: requireRole(can.sell) };
  const finance = { preHandler: requireRole(can.finance) };

  app.get('/bookings', { preHandler: authed }, (req) =>
    tx(req, async (db) => {
      const q = listQuery.parse(req.query);
      const where: string[] = [];
      const params: unknown[] = [];
      const p = (v: unknown) => {
        params.push(v);
        return `$${params.length}`;
      };
      // INQ was renamed ENQ (customer comment 8); old links still work.
      if (q.status) where.push(`b.status = ANY(${p(q.status.split(',').map((s) => s.trim().toUpperCase().replace(/^INQ$/, 'ENQ')))})`);
      if (q.year) where.push(`${PERIOD_YEAR} = ${p(q.year)}`);
      if (q.month) where.push(`${PERIOD_MONTH} = ${p(q.month)}`);
      if (q.owner_id) where.push(`b.owner_id = ${p(q.owner_id)}`);
      if (q.source) where.push(`b.source = ${p(q.source)}`);
      if (q.event_type) where.push(`b.event_type = ${p(q.event_type)}`);
      if (q.lost_reason) where.push(`b.lost_reason = ${p(q.lost_reason)}`);
      if (q.venue_id) where.push(`b.venue_id = ${p(q.venue_id)}`);
      if (q.business_unit_id) where.push(`b.business_unit_id = ${p(q.business_unit_id)}`);
      if (q.from) where.push(`b.event_date >= ${p(q.from)}`);
      if (q.to) where.push(`b.event_date <= ${p(q.to)}`);
      if (q.followup_due) where.push(`b.status IN ('ENQ','TEN') AND b.next_followup_date <= current_date`);
      if (q.signed_missing) where.push(SIGNED_MISSING);
      if (q.q) {
        const like = p(`%${q.q}%`);
        where.push(`(b.booking_no ILIKE ${like} OR b.name ILIKE ${like} OR c.name ILIKE ${like}
                      OR c.phone ILIKE ${like} OR a.name ILIKE ${like} OR b.description ILIKE ${like} OR c.customer_no ILIKE ${like})`);
      }
      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const baseParams = [...params];
      const rows = (
        await db.query(
          `${BOOKING_SELECT} ${whereSql} ORDER BY ${SORTS[q.sort]} LIMIT ${p(q.limit)} OFFSET ${p(q.offset)}`,
          params,
        )
      ).rows;
      const totals = (
        await db.query(
          `SELECT count(*) AS count,
                  count(*) FILTER (WHERE b.status IN ('DEF')) AS definite,
                  coalesce(sum(f.revenue) FILTER (WHERE b.status IN ('DEF')), 0) AS revenue,
                  coalesce(sum(f.gross_margin) FILTER (WHERE b.status IN ('DEF')), 0) AS gross_margin,
                  coalesce(sum(f.net_profit) FILTER (WHERE b.status IN ('DEF')), 0) AS net_profit,
                  coalesce(sum(f.outstanding), 0) AS outstanding,
                  count(*) FILTER (WHERE ${SIGNED_MISSING}) AS signed_missing
           FROM bookings b JOIN booking_finance f ON f.booking_id = b.id
           LEFT JOIN contacts c ON c.id = b.contact_id LEFT JOIN accounts a ON a.id = b.account_id
           ${whereSql}`,
          baseParams,
        )
      ).rows[0];
      const hidden = hiddenFields(req);
      if (hidden.includes('finance')) Object.assign(totals, { revenue: null, gross_margin: null, net_profit: null, outstanding: null });
      return { rows: rows.map((r) => redactBooking(r, hidden)), totals };
    }),
  );

  app.get('/bookings/:id', { preHandler: authed }, (req) =>
    tx(req, async (db) => {
      const hidden = hiddenFields(req);
      const b = redactBooking(await bookingDetail(db, id.parse(req.params).id), hidden);
      // The client's prices follow the contract value: hidden together.
      if (hidden.includes('contract_value')) b.contract_lines = b.contract_lines.map((l: Record<string, unknown>) => ({ ...l, unit_price: null }));
      return b;
    }),
  );

  app.post('/bookings', sell, (req, reply) =>
    tx(req, async (db) => {
      const { contact, force, status: initialStatus, payment, payouts, followup, ...parsed } = bookingCreate.parse(req.body);
      const body = normalizeEventDate(stripHidden(parsed, hiddenFields(req)));

      let businessUnitId = body.business_unit_id;
      if (!businessUnitId) {
        const { rows } = await db.query('SELECT id FROM business_units WHERE is_active ORDER BY code LIMIT 1');
        if (!rows[0]) throw badRequest('Create a business unit first');
        businessUnitId = rows[0].id as string;
      }
      if (!body.contact_id && contact) body.contact_id = await findOrCreateContact(db, contact);
      if (body.function_space_id && !body.venue_id) {
        const space = await getRow<{ venue_id: string }>(db, 'function_spaces', body.function_space_id, 'Function space');
        body.venue_id = space.venue_id;
      }

      if (!body.currency) {
        const { rows } = await db.query('SELECT currency FROM tenants WHERE id = current_tenant_id()');
        body.currency = rows[0].currency;
      }
      const ownerId = body.owner_id === undefined ? req.user.sub : body.owner_id;
      assertCanAssign(req, ownerId);
      const year = body.event_y ?? Number((body.inquiry_date ?? new Date().toISOString()).slice(0, 4));
      const booking = await insertRow<{ id: string; status: BookingStatus }>(db, 'bookings', {
        ...body,
        business_unit_id: businessUnitId,
        booking_no: await nextBookingNo(db, businessUnitId, year),
        status: initialStatus,
        owner_id: ownerId,
        created_by: req.user.sub,
      });
      await db.query(
        `INSERT INTO booking_status_history (tenant_id, booking_id, to_status, changed_by)
         VALUES (current_tenant_id(), $1, $2, $3)`,
        [booking.id, initialStatus, req.user.sub],
      );

      // A booking with a date and a room gets a default evening event on the diary.
      if (body.event_date && body.function_space_id) {
        await db.query(
          `INSERT INTO booking_events (tenant_id, booking_id, function_space_id, name, start_at, end_at, expected_pax)
           SELECT current_tenant_id(), $1, $2, 'Main event',
                  ($3::date + time '18:00') AT TIME ZONE t.timezone,
                  ($3::date + time '23:59') AT TIME ZONE t.timezone, $4
           FROM tenants t WHERE t.id = current_tenant_id()`,
          [booking.id, body.function_space_id, body.event_date, body.pax ?? null],
        );
      }

      if (BLOCKING.includes(initialStatus)) {
        const conflicts = await findConflicts(db, booking.id);
        if (conflicts.length && !canForce(req, force)) {
          throw conflict('The function space is already booked for this time', { conflicts });
        }
      }
      await saveFormExtras(db, req, booking.id, { payment, payouts, followup });
      reply.code(201);
      return redactBooking(await bookingDetail(db, booking.id), hiddenFields(req));
    }),
  );

  app.patch('/bookings/:id', sell, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      const { payment, payouts, followup, ...parsed } = bookingPatch.parse(req.body);
      const body = stripHidden(parsed, hiddenFields(req));
      const ctx = await writable(db, req, bookingId);
      assertCanAssign(req, body.owner_id);
      if (body.function_space_id && body.venue_id === undefined) {
        const space = await getRow<{ venue_id: string }>(db, 'function_spaces', body.function_space_id, 'Function space');
        body.venue_id = space.venue_id;
      }
      const before = await getRow<Record<string, unknown>>(db, 'bookings', bookingId, 'Booking');
      normalizeEventDate(body, before as Parameters<typeof normalizeEventDate>[1]);
      await updateRow(db, 'bookings', bookingId, body, 'Booking');
      const changed = Object.keys(body).filter((k) => String(before[k] ?? '') !== String((body as Record<string, unknown>)[k] ?? ''));
      if (changed.length) await logChange(db, req, ctx, 'updated', { fields: changed });
      if (changed.includes('contract_value') || changed.includes('manual_revenue')) await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
      await saveFormExtras(db, req, bookingId, { payment, payouts, followup });
      return redactBooking(await bookingDetail(db, bookingId), hiddenFields(req));
    }),
  );

  app.post('/bookings/:id/status', sell, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      const { status: to, reason, note, force } = statusChange.parse(req.body);
      const ctx = await writable(db, req, bookingId);
      const from = await bookingStatus(db, bookingId);
      assertTransition(from, to);
      if (from === to) return redactBooking(await bookingDetail(db, bookingId), hiddenFields(req));
      if ((to === 'LOS' || to === 'CXL') && !reason) {
        throw badRequest(to === 'LOS' ? 'A lost reason is required' : 'A cancellation reason is required');
      }
      await assertConditions(db, bookingId, to);
      if (to === 'LOS' && !(await db.query(`SELECT 1 FROM lookups WHERE type = 'lost_reason' AND code = $1`, [reason])).rows[0]) {
        throw badRequest('Choose the lost reason from the list');
      }

      if (BLOCKING.includes(to)) {
        const conflicts = await findConflicts(db, bookingId);
        if (conflicts.length && !canForce(req, force)) {
          throw conflict('The function space is already booked for this time', { conflicts });
        }
      }

      await db.query(
        `UPDATE bookings SET status = $2,
                lost_reason   = CASE WHEN $2 = 'LOS' THEN $3 ELSE lost_reason END,
                lost_reason_note = CASE WHEN $2 = 'LOS' THEN $4 ELSE lost_reason_note END,
                cancel_reason = CASE WHEN $2 = 'CXL' THEN $3 ELSE cancel_reason END
         WHERE id = $1`,
        [bookingId, to, reason ?? null, note ?? null],
      );
      await db.query(
        `INSERT INTO booking_status_history (tenant_id, booking_id, from_status, to_status, reason, changed_by, on_behalf_of)
         VALUES (current_tenant_id(), $1, $2, $3, $4, $5, $6)`,
        [bookingId, from, to, to === 'LOS' && note ? `${reason} · ${note}` : reason ?? null, req.user.sub, ctx.onBehalfOf],
      );
      return redactBooking(await bookingDetail(db, bookingId), hiddenFields(req));
    }),
  );


  // ---- events --------------------------------------------------------------

  async function checkEventConflicts(
    req: FastifyRequest,
    db: Db,
    bookingId: string,
    event: { function_space_id?: string | null; start_at: string; end_at: string },
    force?: boolean,
  ) {
    if (!BLOCKING.includes(await bookingStatus(db, bookingId))) return;
    const conflicts = await findConflicts(db, bookingId, {
      function_space_id: event.function_space_id ?? null,
      start_at: event.start_at,
      end_at: event.end_at,
    });
    if (conflicts.length && !canForce(req, force)) {
      throw conflict('The function space is already booked for this time', { conflicts });
    }
  }

  app.post('/bookings/:id/events', sell, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      const { force, ...body } = eventSchema.extend({ force: z.boolean().optional() }).parse(req.body);
      const ctx = await writable(db, req, bookingId);
      if (new Date(body.end_at) <= new Date(body.start_at)) throw badRequest('End must be after start');
      await checkEventConflicts(req, db, bookingId, body, force);
      const event = await insertRow<{ id: string }>(db, 'booking_events', { ...body, booking_id: bookingId });
      await logChange(db, req, ctx, 'event added', { name: body.name, start_at: body.start_at });
      return event;
    }),
  );

  app.patch('/booking-events/:id', sell, (req) =>
    tx(req, async (db) => {
      const eventId = id.parse(req.params).id;
      const { force, ...body } = eventSchema.partial().extend({ force: z.boolean().optional() }).parse(req.body);
      const current = await getRow<{ booking_id: string; name: string; function_space_id: string | null; start_at: Date; end_at: Date }>(
        db, 'booking_events', eventId, 'Event');
      const ctx = await writable(db, req, current.booking_id);
      const merged = {
        function_space_id: body.function_space_id === undefined ? current.function_space_id : body.function_space_id,
        start_at: body.start_at ?? current.start_at.toISOString(),
        end_at: body.end_at ?? current.end_at.toISOString(),
      };
      if (new Date(merged.end_at) <= new Date(merged.start_at)) throw badRequest('End must be after start');
      await checkEventConflicts(req, db, current.booking_id, merged, force);
      const event = await updateRow(db, 'booking_events', eventId, body, 'Event');
      await logChange(db, req, ctx, 'event changed', { name: body.name ?? current.name, fields: Object.keys(body) });
      return event;
    }),
  );

  app.delete('/booking-events/:id', sell, (req) =>
    tx(req, async (db) => {
      const eventId = id.parse(req.params).id;
      const ctx = await writable(db, req, await bookingOf(db, 'booking_events', eventId, 'Event'));
      await deleteRow(db, 'booking_events', eventId, 'Event');
      await logChange(db, req, ctx, 'event removed');
      return { ok: true };
    }),
  );

  // ---- revenue / cost lines ----------------------------------------------

  app.post('/bookings/:id/items', sell, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      const body = itemSchema.parse(req.body);
      const ctx = await writable(db, req, bookingId);
      const item = await insertRow(db, 'booking_items', { ...body, booking_id: bookingId });
      await logChange(db, req, ctx, 'line added', { description: body.description, amount: body.quantity * body.unit_price });
      await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
      return item;
    }),
  );
  app.patch('/booking-items/:id', sell, (req) =>
    tx(req, async (db) => {
      const itemId = id.parse(req.params).id;
      const body = itemSchema.partial().parse(req.body);
      const bookingId = await bookingOf(db, 'booking_items', itemId, 'Line');
      const ctx = await writable(db, req, bookingId);
      const item = await updateRow(db, 'booking_items', itemId, body, 'Line');
      await logChange(db, req, ctx, 'line changed', { fields: Object.keys(body) });
      await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
      return item;
    }),
  );
  app.delete('/booking-items/:id', sell, (req) =>
    tx(req, async (db) => {
      const itemId = id.parse(req.params).id;
      const bookingId = await bookingOf(db, 'booking_items', itemId, 'Line');
      const ctx = await writable(db, req, bookingId);
      await deleteRow(db, 'booking_items', itemId, 'Line');
      await logChange(db, req, ctx, 'line removed');
      await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
      return { ok: true };
    }),
  );

  // ---- payments (never by a delegate) ---------------------------------------

  // MONEY RECEIVED (DP): the salesperson records the client's down payment on their own contract.
  app.post('/bookings/:id/down-payment', sell, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      if (hiddenFields(req).includes('money_received')) throw forbidden('Money received is not available to your role');
      const body = paymentSchema.pick({ paid_on: true, amount: true, method: true, bank_account: true, reference: true, notes: true, pay_type: true })
        .extend({ pay_type: payTypes.default('DEPOSIT') }).parse(req.body);
      if (body.amount <= 0) throw badRequest('A down payment must be more than zero');
      const ctx = await writable(db, req, bookingId, { money: true });
      const payment = await insertRow(db, 'payments', { ...body, kind: 'deposit', booking_id: bookingId, created_by: req.user.sub });
      await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
      await logChange(db, req, ctx, 'down payment recorded', { amount: body.amount, paid_on: body.paid_on });
      return payment;
    }),
  );

  app.post('/bookings/:id/payments', finance, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      const body = paymentSchema.parse(req.body);
      const ctx = await writable(db, req, bookingId, { money: true });
      const payment = await insertRow(db, 'payments', { ...body, booking_id: bookingId, created_by: req.user.sub });
      await syncStatus(db, bookingId, 'money_changed', req.user.sub, ctx.onBehalfOf);
      await logChange(db, req, ctx, 'payment recorded', { amount: body.amount, paid_on: body.paid_on });
      return payment;
    }),
  );
  app.delete('/payments/:id', finance, (req) =>
    tx(req, async (db) => {
      const paymentId = id.parse(req.params).id;
      const payment = await getRow<{ booking_id: string; amount: number }>(db, 'payments', paymentId, 'Payment');
      const ctx = await writable(db, req, payment.booking_id, { money: true });
      await deleteRow(db, 'payments', paymentId, 'Payment');
      await syncStatus(db, payment.booking_id, 'money_changed', req.user.sub, ctx.onBehalfOf);
      await logChange(db, req, ctx, 'payment deleted', { amount: payment.amount });
      return { ok: true };
    }),
  );

  // ---- commission & shares (never by a delegate) -----------------------------

  app.post('/bookings/:id/payouts', finance, (req) =>
    tx(req, async (db) => {
      const bookingId = id.parse(req.params).id;
      const body = payoutSchema.parse(req.body);
      const ctx = await writable(db, req, bookingId, { money: true });
      const payout = await insertRow(db, 'booking_payouts', { ...body, booking_id: bookingId });
      await logChange(db, req, ctx, `${body.kind} added`, { payee: body.payee_name, pct: body.pct });
      return payout;
    }),
  );
  app.patch('/booking-payouts/:id', finance, (req) =>
    tx(req, async (db) => {
      const payoutId = id.parse(req.params).id;
      const body = payoutFields.partial().parse(req.body);
      if (('pct' in body || 'fixed_amount' in body) && !oneOf({ pct: body.pct ?? null, fixed_amount: body.fixed_amount ?? null })) throw badRequest('Give a % or an amount');
      const ctx = await writable(db, req, await bookingOf(db, 'booking_payouts', payoutId, 'Payout'), { money: true });
      if (body.status === 'paid' && body.paid_on === undefined) body.paid_on = new Date().toISOString().slice(0, 10);
      const payout = await updateRow(db, 'booking_payouts', payoutId, body, 'Payout');
      await logChange(db, req, ctx, body.status === 'paid' ? 'payout marked paid' : 'payout changed', { fields: Object.keys(body) });
      return payout;
    }),
  );
  app.delete('/booking-payouts/:id', finance, (req) =>
    tx(req, async (db) => {
      const payoutId = id.parse(req.params).id;
      const ctx = await writable(db, req, await bookingOf(db, 'booking_payouts', payoutId, 'Payout'), { money: true });
      await deleteRow(db, 'booking_payouts', payoutId, 'Payout');
      await logChange(db, req, ctx, 'payout removed');
      return { ok: true };
    }),
  );
}

/** Stamp (or clear) the fully-paid date once receipts cover the billable amount. */
