import type { Status } from './api';
import { intlLocale, t } from './i18n';

let currency = 'KWD';
let timeZone: string | undefined;

/** Money and times follow the workspace, not the viewer's browser. */
export function setTenantLocale(c: string, tz: string) {
  currency = c;
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: tz });
    timeZone = tz;
  } catch {
    timeZone = undefined;
  }
}

/** Wall-clock parts of an instant in the workspace time zone. */
function zoned(d: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  return { y: parts.year, m: parts.month, d: parts.day, h: parts.hour, min: parts.minute };
}

const decimals = () => (['KWD', 'BHD', 'OMR', 'JOD'].includes(currency) ? 3 : 2);

export function money(v: number | null | undefined, opts: { compact?: boolean; code?: boolean } = {}): string {
  if (v === null || v === undefined) return '—';
  const n = new Intl.NumberFormat(intlLocale(), opts.compact
    ? { notation: 'compact', maximumFractionDigits: 1 }
    : { minimumFractionDigits: decimals(), maximumFractionDigits: decimals() }).format(v);
  return opts.code ? `${n} ${currency}` : n;
}

export function num(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : new Intl.NumberFormat(intlLocale()).format(v);
}

export function pct(v: number | null | undefined, digits = 1): string {
  return v === null || v === undefined ? '—' : `${(v * 100).toFixed(digits)}%`;
}

export function date(v: string | null | undefined): string {
  if (!v) return '—';
  const d = new Date(v.length === 10 ? `${v}T00:00:00` : v);
  return d.toLocaleDateString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Event date parts (flexible event date, 2026-12-02): any of Y, M and D may be known alone. */
export interface EventParts { event_date?: string | null; event_y?: number | null; event_m?: number | null; event_d?: number | null }

/** The event date for display: the full date when known, otherwise the known parts as "2027 | 03 | —". */
export function eventDate(b: EventParts): string {
  if (b.event_date) return date(b.event_date);
  if (b.event_y == null && b.event_m == null && b.event_d == null) return '—';
  const part = (v: number | null | undefined, w: number) => (v == null ? '—' : String(v).padStart(w, '0'));
  return `${part(b.event_y, 4)} | ${part(b.event_m, 2)} | ${part(b.event_d, 2)}`;
}

export function dateTime(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleString(intlLocale(), { timeZone, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function time(v: string): string {
  return new Date(v).toLocaleTimeString(intlLocale(), { timeZone, hour: '2-digit', minute: '2-digit' });
}

/** Calendar day (YYYY-MM-DD) of an instant in the workspace time zone. */
export function dayOf(v: string | Date): string {
  const z = zoned(new Date(v));
  return `${z.y}-${z.m}-${z.d}`;
}

export function today(): string {
  return dayOf(new Date());
}

/** 'YYYY-MM-DDTHH:mm' in the workspace zone, for <input type="datetime-local">. */
export function toLocalInput(iso: string): string {
  const z = zoned(new Date(iso));
  return `${z.y}-${z.m}-${z.d}T${z.h}:${z.min}`;
}

/** Inverse of toLocalInput: workspace wall-clock time -> ISO instant. */
export function fromLocalInput(local: string): string {
  const [datePart, timePart = '00:00'] = local.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [h, min] = timePart.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  const z = zoned(new Date(guess));
  const offset = Date.UTC(+z.y, +z.m - 1, +z.d, +z.h, +z.min) - guess;
  return new Date(guess - offset).toISOString();
}

/** English status names (also the translation keys); use statusLabel() for display. */
export const STATUS_LABEL: Record<Status, string> = {
  ENQ: 'Enquiry', TEN: 'Offer sent', DEF: 'Signed', LOS: 'Lost', CXL: 'Cancelled',
};
/** Statuses that only appear in older history (before customer comment 9). */
const OLD_STATUS: Record<string, string> = { INQ: 'Enquiry', ACT: 'Actualised', PAID: 'Fully paid' };

/** Moves by hand (the daily report's STATUS CONDITIONS): TEN needs an offer, DEF a signed copy. */
export const TRANSITIONS: Record<Status, Status[]> = {
  ENQ: ['TEN', 'DEF', 'LOS', 'CXL'],
  TEN: ['ENQ', 'DEF', 'LOS', 'CXL'],
  DEF: ['TEN', 'CXL'],
  LOS: ['ENQ', 'TEN', 'CXL'],
  CXL: ['TEN'],
};

export const PAYMENT_LABEL: Record<string, string> = {
  DP: 'Down payment', PAID: 'Fully paid', INVOICED: 'Invoiced', 'TO INVOICE': 'To invoice', 'TO PAY': 'To pay', REJECTED: 'Rejected', CANCELED: 'Canceled',
};

export const statusLabel = (s: Status) => t(STATUS_LABEL[s] ?? OLD_STATUS[s] ?? s);

/** Short month names in the active language. */
export function monthNames(): string[] {
  const f = new Intl.DateTimeFormat(intlLocale(), { month: 'short', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, i) => f.format(new Date(Date.UTC(2026, i, 15))));
}

/** "Good morning" etc. by the workspace clock. */
export function greeting(): string {
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return h < 12 ? t('Good morning') : h < 18 ? t('Good afternoon') : t('Good evening');
}

export function longToday(): string {
  return new Date().toLocaleDateString(intlLocale(), { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** Today as numbers, dd/mm/yyyy, in the workspace time zone (no month names: customer comment 9). */
export function numericToday(): string {
  const { y, m, d } = zoned(new Date());
  return `${d}/${m}/${y}`;
}
