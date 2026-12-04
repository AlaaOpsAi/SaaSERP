import { useEffect, useMemo, useRef } from 'react';
import type { Activity, Booking, PayType, Payment, Payout, Status } from '../api';
import { useAuth, useHidden } from '../auth';
import { useBusinessUnits, useLookups, useUsers, useVenues } from '../hooks';
import { date, money, pct, statusLabel, today, TRANSITIONS } from '../format';
import { Field, LookupSelect, useDirty, useForm } from './ui';
import { EventDateInput, impossibleDay } from './EventDateInput';
import { t } from '../i18n';

/** Client details of the contract (GROUP 3 · CLIENT DETAILS). */
export interface ClientValues {
  first_name?: string | null; family_name?: string | null; phone?: string | null; email?: string | null;
  social_handle?: string | null; nationality?: string | null; address?: string | null;
  /** Two numbers, each with its own country code (answer 7, 2026-12-04). */
  phone_cc?: string | null; mobile2?: string | null; mobile2_cc?: string | null;
  country?: string | null; alias?: string | null; category?: string | null;
}

/** One TEAM COMM / SHARE line of GROUP 2: a % or an amount (answer 6). */
export interface PayoutSlot {
  id?: string; kind: 'commission' | 'share'; user_id: string | null; payee_name: string | null;
  mode: 'pct' | 'amount'; value: number | null; paid: boolean; amount?: number | null;
}

export interface PaymentLine { paid_on: string; pay_type: PayType; amount: number | null; method: string; bank_account: string | null }

export type BookingFormValues = Partial<Booking> & {
  contact?: ClientValues;
  /** STATUS chosen in the form: the reason (LOS / CXL) and the LOS "specify" text go with it. */
  status_reason?: string | null; status_note?: string | null;
  payment_line?: PaymentLine;
  payout_slots?: PayoutSlot[];
  followup_date?: string | null; followup_todo?: string | null;
  /** New contract chosen as TEN or DEF: the offer sent, or the client's signed copy, attached on save. */
  status_file?: File | null;
};

/** What the edit form needs from the contract on top of its fields. */
type Initial = Partial<Booking> & { payments?: Payment[]; payouts?: Payout[]; activities?: Activity[] };

/** One line of a group: the title on top, the field under it (customer comment 2026-12-04). */
function Line({ label, children, group }: { label: string; children: React.ReactNode; group?: boolean }) {
  return group
    ? <div className="form-line" role="group" aria-label={label}><span className="form-line-label">{label}</span><div>{children}</div></div>
    : <label className="form-line"><span className="form-line-label">{label}</span>{children}</label>;
}

const COUNTRY_CODES = ['+965', '+966', '+971', '+973', '+974', '+968', '+962', '+961', '+20', '+90', '+44', '+1', '+91', '+63'];

/** The client fields of a booking, ready to edit. Older clients have one name only: it goes in "first name". */
export function clientOf(b: Partial<Booking>): ClientValues {
  return {
    first_name: b.contact_first_name ?? (b.contact_family_name ? null : b.contact_name) ?? null,
    family_name: b.contact_family_name ?? null,
    phone: b.contact_phone ?? null, email: b.contact_email ?? null, social_handle: b.contact_social_handle ?? null,
    nationality: b.contact_nationality ?? null, address: b.contact_address ?? null,
    phone_cc: b.contact_phone_cc ?? null, mobile2: b.contact_mobile2 ?? null, mobile2_cc: b.contact_mobile2_cc ?? null,
    country: b.contact_country ?? null, alias: b.contact_alias ?? null, category: b.contact_category ?? null,
  };
}

/** TEAM COMM 1 / 2 and SHARE 1 / 2 from the contract's commission and share lines (the first two of each). */
function slotsOf(payouts: Payout[] = []): PayoutSlot[] {
  const of = (kind: 'commission' | 'share') => {
    const list = payouts.filter((p) => p.kind === kind).slice(0, 2);
    return [0, 1].map((i): PayoutSlot => {
      const p = list[i];
      return p
        ? { id: p.id, kind, user_id: p.user_id ?? null, payee_name: p.payee_name, mode: p.pct == null ? 'amount' : 'pct',
            value: p.pct == null ? p.fixed_amount : Math.round(p.pct * 10000) / 100, paid: p.status === 'paid', amount: p.amount }
        : { kind, user_id: null, payee_name: null, mode: 'pct', value: null, paid: false };
    });
  };
  return [...of('commission'), ...of('share')];
}

/** PAYMENT DEADLINE (answer 5): 4 days before the delivery (event) date, or 25 days after it with credit facility. */
export function paymentDeadline(v: { event_y?: number | null; event_m?: number | null; event_d?: number | null; credit_facility?: boolean | null }): string | null {
  const { event_y: y, event_m: m, event_d: d } = v;
  if (y == null || m == null || d == null || impossibleDay({ event_y: y, event_m: m, event_d: d })) return null;
  const day = new Date(Date.UTC(y, m - 1, d + (v.credit_facility ? 25 : -4)));
  return day.toISOString().slice(0, 10);
}

/**
 * Create / edit form for a contract (customer comment 2026-12-04, after testing): GROUP 1 · CONTRACT DETAILS,
 * GROUP 2 · PAYMENT DETAILS and GROUP 3 · CLIENT DETAILS side by side, GROUP 4 · ACTIVITY under them, then
 * OTHER DETAILS. Fields hidden from the user's role (Admin → Contract fields) are left out.
 */
export function BookingForm({ initial, isNew, onSubmit, id, onDirty }: {
  initial?: Initial; isNew?: boolean; onSubmit: (v: BookingFormValues) => void; id: string;
  /** Told whether the form has unsaved changes (for "Discard your changes?"). */
  onDirty?: (dirty: boolean) => void;
}) {
  const { data: lookups } = useLookups();
  const { data: users } = useUsers();
  const { data: venues } = useVenues();
  const { data: units } = useBusinessUnits();
  const { me, can } = useAuth();
  const hidden = useHidden();
  const payments = initial?.payments ?? [];
  const { form, set, bind, bindNum } = useForm<BookingFormValues>({
    inquiry_date: today(),
    credit_facility: false,
    ...initial,
    // Country codes start as +965 (Kuwait); a code without its number is not saved.
    contact: initial ? { ...clientOf(initial), phone_cc: initial.contact_phone_cc ?? '+965', mobile2_cc: initial.contact_mobile2_cc ?? '+965' } : { phone_cc: '+965', mobile2_cc: '+965' },
    payment_line: { paid_on: today(), pay_type: payments.length ? 'INSTALMENT' : 'DEPOSIT', amount: null, method: 'BANK', bank_account: null },
    payout_slots: slotsOf(initial?.payouts),
    followup_date: null, followup_todo: null,
  });
  const dirty = useDirty(form);
  useEffect(() => onDirty?.(dirty), [dirty, onDirty]);
  const client = form.contact ?? {};
  const bindClient = (k: keyof ClientValues) => ({
    value: client[k] ?? '',
    onChange: (e: { target: { value: string } }) => set('contact')({ ...client, [k]: e.target.value || null }),
  });
  const payment = form.payment_line!;
  const setPayment = (patch: Partial<PaymentLine>) => set('payment_line')({ ...payment, ...patch });
  const slots = form.payout_slots ?? [];
  const setSlot = (i: number, patch: Partial<PayoutSlot>) => set('payout_slots')(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  // STATUS: ENQ by default. A new contract may start in any status (user request 2026-12-04): TEN and DEF
  // need the offer or the signed copy, attached here; LOS and CXL need their reason. Later, the current
  // status and the moves allowed from it.
  const current = (initial?.status ?? 'ENQ') as Status;
  const statusChoices: Status[] = isNew ? ['ENQ', 'TEN', 'DEF', 'LOS', 'CXL'] : [current, ...TRANSITIONS[current]];
  const needsFile = isNew && (form.status === 'TEN' || form.status === 'DEF');
  const tooBig = Boolean(form.status_file && form.status_file.size > 15 * 1024 * 1024);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => { fileInput.current?.setCustomValidity(tooBig ? t('The file is larger than 15 MB') : ''); }, [tooBig]);
  const losing = form.status === 'LOS' && form.status !== initial?.status;
  const spaces = useMemo(() => venues?.find((v) => v.id === form.venue_id)?.spaces ?? [], [venues, form.venue_id]);
  const deadline = paymentDeadline(form);
  const overdue = Boolean(deadline && deadline < today() && initial?.status === 'DEF' && (initial?.outstanding ?? 0) > 0);
  const seeMoney = !hidden('money_received');
  const seeFinance = !hidden('finance');
  const seePayouts = seeFinance && can('finance');
  const cfPct = me?.tenant.credit_facility_pct ?? 0;
  const nextFollowup = initial?.activities
    ?.filter((a) => (a.type === 'followup' || a.type === 'call') && !a.completed_at)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))[0];
  const label = (kind: string, i: number) => (kind === 'commission' ? `TEAM COMM ${i + 1}` : `SHARE ${i + 1}`);

  return (
    <form id={id} className="stack booking-form" onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}>
      <div className="form-trio">
        {/* ---- GROUP 1 · CONTRACT DETAILS ---- */}
        <section className="form-group">
          <h3>{t('GROUP 1 · CONTRACT DETAILS')}</h3>
          <div className="form-lines">
            {!hidden('business_unit') && (
              <Line label={t('COMPANY')}>
                {isNew ? (
                  <select {...bind('business_unit_id')}>
                    <option value="">{units?.length === 1 ? `${units[0].code} · ${units[0].name}` : t('Default')}</option>
                    {(units?.length ?? 0) > 1 && units!.map((u) => <option key={u.id} value={u.id}>{u.code} · {u.name}</option>)}
                  </select>
                ) : (
                  // The contract number comes from the company, so it stays as it is once the contract exists.
                  <input readOnly value={[initial?.business_unit_code, initial?.business_unit_name].filter(Boolean).join(' · ')}
                    title={t('The contract number comes from the company, so it cannot be changed.')} />
                )}
              </Line>
            )}
            {!hidden('branch') && <Line label={t('BRANCH')}><LookupSelect options={lookups?.branch} value={form.branch} onChange={set('branch')} /></Line>}
            <Line label={t('STATUS')}>
              <select value={form.status ?? 'ENQ'}
                onChange={(e) => { set('status')(e.target.value as Status); set('status_reason')(null); set('status_note')(null); }}>
                {statusChoices.map((st) => <option key={st} value={st}>{st} · {statusLabel(st)}</option>)}
              </select>
            </Line>
            {needsFile && (
              <Line label={form.status === 'TEN' ? t('OFFER SENT (FILE)') : t('SIGNED COPY (FILE)')}>
                <input ref={fileInput} type="file" required accept="application/pdf,image/jpeg,image/png"
                  onChange={(e) => set('status_file')(e.target.files?.[0] ?? null)} />
              </Line>
            )}
            {needsFile && <span className="small muted">{form.status === 'TEN'
              ? t('The offer you sent (PDF or picture). It is attached to the contract.')
              : t("The client's signed offer or contract (PDF or picture). It is attached to the contract.")}</span>}
            {tooBig && <span className="small" style={{ color: 'var(--danger)' }}>{t('The file is larger than 15 MB')}</span>}
            {form.status === 'CXL' && form.status !== initial?.status && (
              <Line label={t('Cancellation reason')}><input required value={form.status_reason ?? ''} onChange={(e) => set('status_reason')(e.target.value || null)} /></Line>
            )}
            <Line label={t('EVENT DATE | DELIVERY DT')} group>
              <EventDateInput label={t('EVENT DATE | DELIVERY DT')} value={{ event_y: form.event_y, event_m: form.event_m, event_d: form.event_d }}
                onChange={(v) => { set('event_y')(v.event_y ?? null); set('event_m')(v.event_m ?? null); set('event_d')(v.event_d ?? null); }} />
              {impossibleDay({ event_y: form.event_y, event_m: form.event_m, event_d: form.event_d }) && (
                <span className="small" style={{ color: 'var(--danger)' }}>{t("This day doesn't exist in that month.")}</span>
              )}
            </Line>
            <Line label={t('HOTEL | LOCATION')}>
              <select value={form.venue_id ?? ''} onChange={(e) => { set('venue_id')(e.target.value || null); set('function_space_id')(null); }}>
                <option value="">—</option>
                {venues?.filter((v) => v.is_active || v.id === form.venue_id).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </Line>
            <Line label={t('HALL | AREA')}>
              {spaces.length > 0 ? (
                <select {...bind('function_space_id')}>
                  <option value="">—</option>
                  {spaces.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}{sp.capacity ? ` (${sp.capacity})` : ''}</option>)}
                </select>
              ) : <input {...bind('hall_text')} />}
            </Line>
            {!hidden('pax') && <Line label={t('PAX | UNITS')}><input {...bindNum('pax')} min={0} step={1} /></Line>}
            {!hidden('rate') && <Line label={t('RATE PP | PU')}><input {...bindNum('rate')} /></Line>}
            {!hidden('rate') && <Line label={t('TERM | DAYS | RN')}><input {...bindNum('term_days')} min={0} step={1} /></Line>}
          </div>
        </section>

        {/* ---- GROUP 2 · PAYMENT DETAILS ---- */}
        <section className="form-group">
          <h3>{t('GROUP 2 · PAYMENT DETAILS')}</h3>
          <div className="form-lines">
            {!hidden('contract_value') && <Line label={t('TOTAL CONTRACT VALUE')}><input {...bindNum('contract_value')} /></Line>}
            <Line label={t('PAYMENT DEADLINE')}>
              <input readOnly value={deadline ? date(deadline) : '—'} className={overdue ? 'overdue' : undefined}
                title={t('Automatic: 4 days before the delivery date, or 25 days after it with credit facility.')} />
            </Line>
            {overdue && <span className="small" style={{ color: 'var(--danger)' }}>{t('Overdue: past the payment deadline and not fully paid.')}</span>}
            {seeMoney && (
              <>
                {payments.length > 0 && (
                  <ul className="paid-list small">
                    {payments.map((p) => (
                      <li key={p.id}>{date(p.paid_on)} · {t(payTypeLabel(p.pay_type))} · <strong>{money(p.amount)}</strong> · {p.method}{p.bank_account ? ` · ${p.bank_account}` : ''}</li>
                    ))}
                  </ul>
                )}
                <Line label={t('PAYMENT DATE | TYPE | AMOUNT')} group>
                  <div className="line-multi">
                    <input type="date" aria-label={t('Payment date')} value={payment.paid_on} required={payment.amount != null}
                      onChange={(e) => setPayment({ paid_on: e.target.value })} />
                    <select aria-label={t('Payment type')} value={payment.pay_type} onChange={(e) => setPayment({ pay_type: e.target.value as PayType })}>
                      {(['DEPOSIT', 'INSTALMENT', 'FULL'] as const).map((k) => <option key={k} value={k}>{t(payTypeLabel(k))}</option>)}
                    </select>
                    <input type="number" step="any" min={0} aria-label={t('Amount')} placeholder={t('Amount')} value={payment.amount ?? ''}
                      onChange={(e) => setPayment({ amount: e.target.value === '' ? null : Number(e.target.value) })} />
                  </div>
                </Line>
                <Line label={t('PAYMENT METHOD | BANK ACCOUNT')} group>
                  <div className="line-multi">
                    <LookupSelect options={lookups?.payment_method} value={payment.method} onChange={(v) => setPayment({ method: v ?? 'BANK' })} />
                    <LookupSelect options={lookups?.bank_account} value={payment.bank_account} onChange={(v) => setPayment({ bank_account: v })} />
                  </div>
                </Line>
              </>
            )}
            {!hidden('credit_facility') && (
              <Line label={t('CREDIT FACILITY | FEE APPLIES')} group>
                <div className="line-multi">
                  <select aria-label={t('CREDIT FACILITY')} value={form.credit_facility ? 'Y' : 'N'} onChange={(e) => set('credit_facility')(e.target.value === 'Y')}>
                    <option value="N">{t('No')}</option>
                    <option value="Y">{t('Yes')}</option>
                  </select>
                  <input readOnly aria-label={t('Fee')} value={form.credit_facility
                    ? `${pct(cfPct, 0)}${seeFinance && !isNew && initial?.credit_facility && initial.cf_cost != null ? ` · ${money(initial.cf_cost)}` : ''}`
                    : '—'} />
                </div>
              </Line>
            )}
            {seeFinance && (
              <>
                <Line label={t('OUTSTANDING KWD')}><input readOnly value={isNew ? '—' : money(initial?.outstanding)} /></Line>
                <Line label={t('AGING')}><input readOnly className={(initial?.aging_days ?? 0) > 0 ? 'overdue' : undefined}
                  value={isNew ? '—' : t('{n} days', { n: initial?.aging_days ?? 0 })} title={t('Days past the payment deadline while not fully paid.')} /></Line>
              </>
            )}
            {seePayouts && slots.map((s, i) => (
              <Line key={`${s.kind}${i}`} label={label(s.kind, i % 2)} group>
                <div className="line-multi payout-line">
                  {s.kind === 'commission' ? (
                    <select aria-label={t('Team member')} disabled={s.paid} value={s.user_id ?? ''}
                      onChange={(e) => setSlot(i, { user_id: e.target.value || null, payee_name: users?.find((u) => u.id === e.target.value)?.name ?? null })}>
                      <option value="">—</option>
                      {users?.filter((u) => u.is_active !== false || u.id === s.user_id).map((u) => <option key={u.id} value={u.id}>{u.name}{u.code ? ` (${u.code})` : ''}</option>)}
                    </select>
                  ) : (
                    <input aria-label={t('Name')} placeholder={t('Name')} disabled={s.paid} value={s.payee_name ?? ''}
                      onChange={(e) => setSlot(i, { payee_name: e.target.value || null })} />
                  )}
                  <select aria-label={t('% or amount')} disabled={s.paid} value={s.mode} onChange={(e) => setSlot(i, { mode: e.target.value as PayoutSlot['mode'] })}>
                    <option value="pct">%</option>
                    <option value="amount">{me?.tenant.currency ?? 'KWD'}</option>
                  </select>
                  <input type="number" step="any" min={0} max={s.mode === 'pct' ? 100 : undefined} aria-label={t('Value')} disabled={s.paid}
                    required={Boolean(s.user_id || s.payee_name)} value={s.value ?? ''}
                    onChange={(e) => setSlot(i, { value: e.target.value === '' ? null : Number(e.target.value) })} />
                </div>
                {(s.paid || s.amount != null) && <span className="small muted">= {money(s.amount)}{s.paid ? ` · ${t('Paid')}` : ''}</span>}
              </Line>
            ))}
          </div>
        </section>

        {/* ---- GROUP 3 · CLIENT DETAILS ---- */}
        <section className="form-group">
          <h3>{t('GROUP 3 · CLIENT DETAILS')}</h3>
          <div className="form-lines">
            <Line label={t('CLIENT FIRST NAME | FAMILY NAME')} group>
              <div className="line-multi">
                <input aria-label={t('First name')} {...bindClient('first_name')} />
                <input aria-label={t('Family name')} {...bindClient('family_name')} />
              </div>
            </Line>
            <Line label={t('PHONE NUMBER | COUNTRY CODE | MOBILE NUMBER')} group>
              <div className="stack" style={{ gap: 6 }}>
                <div className="line-phone">
                  <input list="country-codes" aria-label={t('Country code 1')} {...bindClient('phone_cc')} />
                  <input type="tel" aria-label={t('Number 1')} {...bindClient('phone')} />
                </div>
                <div className="line-phone">
                  <input list="country-codes" aria-label={t('Country code 2')} {...bindClient('mobile2_cc')} />
                  <input type="tel" aria-label={t('Number 2')} {...bindClient('mobile2')} />
                </div>
                <datalist id="country-codes">{COUNTRY_CODES.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
            </Line>
            <Line label={t('CATEGORY')}>
              <LookupSelect options={lookups?.client_category} value={client.category ?? null} onChange={(v) => set('contact')({ ...client, category: v })} />
            </Line>
            <Line label={t('COUNTRY | NATIONALITY')} group>
              <div className="line-multi">
                <input aria-label={t('Country')} {...bindClient('country')} />
                <input aria-label={t('Nationality')} {...bindClient('nationality')} />
              </div>
            </Line>
            <Line label={t('ALIAS | INSTAGRAM')} group>
              <div className="line-multi">
                <input aria-label={t('Alias')} {...bindClient('alias')} title={t('Free text: another number, an Instagram ID or anything else.')} />
                <input aria-label={t('Instagram')} {...bindClient('social_handle')} placeholder="@" />
              </div>
            </Line>
            <Line label={t('CLIENT EMAIL')}><input type="email" {...bindClient('email')} /></Line>
            <Line label={t('ADDRESS DETAILS')}><input {...bindClient('address')} /></Line>
            {!hidden('source') && <Line label={t('SOURCE')}><LookupSelect options={lookups?.source} value={form.source} onChange={set('source')} /></Line>}
            {!hidden('owner') && (
              <Line label={t('AM')}>
                <select {...bind('owner_id')}>
                  <option value="">{t('Me')}</option>
                  {users?.filter((u) => u.in_my_team || u.id === form.owner_id).map((u) => <option key={u.id} value={u.id}>{u.name}{u.code ? ` (${u.code})` : ''}</option>)}
                </select>
              </Line>
            )}
          </div>
        </section>
      </div>

      {/* ---- GROUP 4 · ACTIVITY ---- */}
      <section className="form-group">
        <h3>{t('GROUP 4 · ACTIVITY')}</h3>
        <div className="form-quad">
          <Line label={t('ENQUIRY DATE')}><input type="date" required {...bind('inquiry_date')} /></Line>
          <Line label={t('LOG ACTIVITY (DATE)')}>
            <input type="date" value={form.followup_date ?? ''} required={Boolean(form.followup_todo)} onChange={(e) => set('followup_date')(e.target.value || null)} />
          </Line>
          <Line label={t('TODO')}>
            <input value={form.followup_todo ?? ''} required={Boolean(form.followup_date)} placeholder={t('What needs doing, or the target of the meeting / follow-up')}
              onChange={(e) => set('followup_todo')(e.target.value || null)} />
          </Line>
          <Line label={t('LOST REASON')} group>
            <LookupSelect options={lookups?.lost_reason} value={losing ? form.status_reason ?? null : initial?.status === 'LOS' ? initial.lost_reason ?? null : null}
              onChange={set('status_reason')} placeholder={losing ? t('Choose a reason…') : '—'} disabled={!losing} />
            {losing && <input aria-label={t('Specify (optional)')} placeholder={t('Specify (optional)')} value={form.status_note ?? ''}
              onChange={(e) => set('status_note')(e.target.value || null)} style={{ marginTop: 6 }} />}
            {!losing && initial?.status === 'LOS' && initial.lost_reason_note && <span className="small muted">{initial.lost_reason_note}</span>}
          </Line>
        </div>
        {nextFollowup && (
          <p className="small muted" style={{ margin: 0 }}>{t('Next follow-up')}: {date(nextFollowup.due_at)} · {nextFollowup.subject}</p>
        )}
      </section>

      {/* Fields not placed by the customer yet (answer 12, 2026-12-04): kept together until they decide. */}
      <section className="form-group">
        <h3>{t('OTHER DETAILS')}</h3>
        <div className="form-grid">
          <Field label={t('Contract name')} className="span-2"><input required {...bind('name')} placeholder={t('e.g. Latifa wedding')} /></Field>
          {!hidden('event_type') && <Field label={t('Event type')}><LookupSelect options={lookups?.event_type} value={form.event_type} onChange={set('event_type')} /></Field>}
          {!hidden('design') && <Field label={t('Design')}><LookupSelect options={lookups?.design} value={form.design} onChange={set('design')} /></Field>}
          {seeFinance && (
            <>
              <Field label={t('Manual revenue (if no lines)')}><input {...bindNum('manual_revenue')} /></Field>
              <Field label={t('Manual cost (if no lines)')}><input {...bindNum('manual_cost')} /></Field>
              {!isNew && (
                <Field label={t('PAYMENT status')}>
                  <select value={form.payment_status ?? ''} onChange={(e) => set('payment_status')((e.target.value || null) as Booking['payment_status'])}>
                    <option value="">{t('From the money received (DP / PAID)')}</option>
                    {['INVOICED', 'TO INVOICE', 'TO PAY', 'REJECTED', 'CANCELED'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </Field>
              )}
            </>
          )}
          <Field label={t('Decision due')}><input type="date" {...bind('decision_due_date')} /></Field>
          <Field label={t('Request description & notes')} className="span-all"><textarea {...bind('description')} /></Field>
          {!isNew && <Field label={t('Client feedback')} className="span-all"><textarea {...bind('followup_notes')} /></Field>}
        </div>
      </section>
    </form>
  );
}

export function payTypeLabel(k: PayType | null | undefined): string {
  return k === 'DEPOSIT' ? 'Deposit' : k === 'FULL' ? 'Full' : 'Instalment';
}

/** Keep only fields the API accepts for a booking. */
export function bookingPayload(v: BookingFormValues) {
  const keys = ['name', 'business_unit_id', 'event_type', 'source', 'owner_id', 'account_id', 'contact_id', 'venue_id',
    'function_space_id', 'hall_text', 'event_y', 'event_m', 'event_d', 'end_date', 'pax', 'rate', 'term_days', 'inquiry_date',
    'decision_due_date', 'next_followup_date', 'followup_notes', 'description', 'manual_revenue', 'manual_cost',
    'contract_value', 'credit_facility', 'branch', 'design', 'payment_status'] as const;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in v) out[k] = (v as Record<string, unknown>)[k];
  if (out.business_unit_id === null) delete out.business_unit_id;
  if (out.owner_id === null && !('id' in v)) delete out.owner_id;
  return out;
}

/**
 * What the form saves with the contract (GROUP 2 and GROUP 4): the payment received, the TEAM COMM / SHARE
 * lines that changed, and the planned follow-up. Paid commission and share lines are never sent.
 */
export function extrasPayload(v: BookingFormValues, before?: Payout[]) {
  const out: Record<string, unknown> = {};
  const p = v.payment_line;
  if (p && p.amount != null && p.amount > 0) {
    out.payment = { paid_on: p.paid_on, amount: p.amount, pay_type: p.pay_type, method: p.method, bank_account: p.bank_account };
  }
  const original = slotsOf(before);
  const payouts = (v.payout_slots ?? []).flatMap((s, i): Record<string, unknown>[] => {
    if (s.paid) return [];
    const empty = !(s.user_id || s.payee_name) && s.value == null;
    const o = original[i];
    if (s.id && empty) return [{ id: s.id, kind: s.kind, remove: true }];
    if (empty) return [];
    if (s.id && o && o.user_id === s.user_id && o.payee_name === s.payee_name && o.mode === s.mode && o.value === s.value) return [];
    return [{
      ...(s.id ? { id: s.id } : {}), kind: s.kind, user_id: s.user_id, payee_name: s.payee_name,
      pct: s.mode === 'pct' ? (s.value ?? 0) / 100 : null, fixed_amount: s.mode === 'amount' ? s.value ?? 0 : null,
    }];
  });
  if (payouts.length) out.payouts = payouts;
  if (v.followup_date && v.followup_todo) out.followup = { date: v.followup_date, todo: v.followup_todo };
  return out;
}

/** True when the client fields hold anything worth saving. */
export const hasClient = (c?: ClientValues) => Boolean(c && (c.first_name || c.family_name || c.phone || c.mobile2 || c.email || c.alias));

/** Client fields for the API, or undefined when none were filled in. A client needs a name: a number stands in. */
export function clientPayload(c?: ClientValues) {
  if (!c || !hasClient(c)) return undefined;
  const first = c.first_name || (c.family_name ? null : c.phone || c.mobile2 || c.email || c.alias);
  return {
    ...c, first_name: first, name: [first, c.family_name].filter(Boolean).join(' '),
    // A country code without its number is not kept.
    phone_cc: c.phone ? c.phone_cc || null : null, mobile2_cc: c.mobile2 ? c.mobile2_cc || null : null,
  };
}
