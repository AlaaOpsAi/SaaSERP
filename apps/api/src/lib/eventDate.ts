import { badRequest } from './errors.js';

/**
 * Flexible event date (user request 2026-12-02). The event date is three columns, event_y,
 * event_m and event_d, and any of them may be known alone. event_date is the full date, set only
 * when all three form a real day (the database trigger of migration 019 enforces the same rule).
 */
export type EventParts = { event_y?: number | null; event_m?: number | null; event_d?: number | null; event_date?: string | null };

const PART_KEYS = ['event_y', 'event_m', 'event_d'] as const;
const pad = (n: number) => String(n).padStart(2, '0');

/** The full date for Y / M / D, null while one is missing; throws when the day doesn't exist. */
export function fullEventDate(y: number | null | undefined, m: number | null | undefined, d: number | null | undefined): string | null {
  if (y == null || m == null || d == null) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) throw badRequest(`The event date ${y}-${pad(m)}-${pad(d)} does not exist`);
  return `${y}-${pad(m)}-${pad(d)}`;
}

/**
 * Makes a create / update body consistent. Y / M / D win when any of them is sent (missing ones
 * keep their stored value, `before`); otherwise a full event_date (mobile app, older clients) is
 * split into Y / M / D.
 */
export function normalizeEventDate<T extends EventParts>(body: T, before?: EventParts): T {
  if (PART_KEYS.some((k) => body[k] !== undefined)) {
    for (const k of PART_KEYS) if (body[k] === undefined) body[k] = before?.[k] ?? null;
    body.event_date = fullEventDate(body.event_y, body.event_m, body.event_d);
  } else if (body.event_date !== undefined) {
    const [y, m, d] = body.event_date ? body.event_date.split('-').map(Number) : [null, null, null];
    Object.assign(body, { event_y: y, event_m: m, event_d: d });
  }
  return body;
}

/**
 * SQL: the report year and month of a contract (b = bookings). The event's Y and M when known;
 * the enquiry date while no part of the event date is known. A contract with only the event
 * year counts in that year's totals but in no month.
 */
export const PERIOD_YEAR = `coalesce(b.event_y, extract(year FROM b.inquiry_date))`;
export const PERIOD_MONTH = `CASE WHEN b.event_y IS NULL AND b.event_m IS NULL AND b.event_d IS NULL
  THEN extract(month FROM b.inquiry_date) ELSE b.event_m END`;
