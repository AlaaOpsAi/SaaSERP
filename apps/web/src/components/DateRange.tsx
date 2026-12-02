import { CalendarDays } from 'lucide-react';
import { useRef } from 'react';
import { t } from '../i18n';
import type { Range } from './ContractGrid';

/**
 * The date filter of the customer's sketch (customer comment 13):
 *   FROM  [Y ▾] [M ▾] [D ▾]
 *   TO    [Y ▾] [M ▾] [D ▾]
 * Months as numbers. Only a year, or a year and a month, are enough: FROM 2024 TO 2025 is
 * 1 Jan 2024 – 31 Dec 2025; FROM 2025 / 3 TO 2025 / 6 is 1 March – 30 June. A calendar button
 * picks an exact day. Used by the filter of every date column (the ▾ in its header).
 */

const pad = (n: number) => String(n).padStart(2, '0');
const lastDay = (y: number, m: number) => new Date(y, m, 0).getDate();

/** Y | M | D cells → a date; missing parts widen it to the whole year or month (start, or end for TO). */
function toIso(parts: string[] | undefined, end: boolean) {
  const [y, m, d] = (parts ?? []).map((x) => (x ? Number(x) : 0));
  if (!y) return undefined;
  const mm = m || (end ? 12 : 1);
  const dd = d || (end ? lastDay(y, mm) : 1);
  return `${y}-${pad(mm)}-${pad(Math.min(dd, lastDay(y, mm)))}`;
}
const cellsOf = (iso?: string) => (iso ? iso.split('-').map((x) => String(Number(x))) : undefined);

function YmdRow({ label, value, onChange }: { label: string; value: string[] | undefined; onChange: (v: string[]) => void }) {
  const [y = '', m = '', d = ''] = value ?? [];
  const picker = useRef<HTMLInputElement>(null);
  const year = new Date().getFullYear();
  const set = (i: number, v: string) => { const next = [y, m, d]; next[i] = v; onChange(next); };
  return (
    <div className="ymd-row" role="group" aria-label={label}>
      <span className="ymd-label">{label}</span>
      <select value={y} onChange={(e) => set(0, e.target.value)} aria-label={`${label} Y`}>
        <option value="">Y</option>
        {/* Oldest first (customer comment 11): the chosen year sits between the one before and the one after. */}
        {Array.from({ length: year + 3 - 2017 }, (_, i) => 2017 + i).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select value={m} onChange={(e) => set(1, e.target.value)} aria-label={`${label} M`} disabled={!y}>
        <option value="">M</option>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select value={d} onChange={(e) => set(2, e.target.value)} aria-label={`${label} D`} disabled={!m}>
        <option value="">D</option>
        {Array.from({ length: y && m ? lastDay(Number(y), Number(m)) : 31 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <button type="button" className="sm ghost ymd-cal" aria-label={t('Pick on a calendar')} onClick={() => picker.current?.showPicker?.()}>
        <CalendarDays className="ico" aria-hidden />
      </button>
      <input ref={picker} type="date" className="ymd-picker" tabIndex={-1} aria-hidden
        value={y && m && d ? `${y}-${pad(Number(m))}-${pad(Number(d))}` : ''}
        onChange={(e) => onChange(e.target.value ? cellsOf(e.target.value)! : ['', '', ''])} />
    </div>
  );
}

/** FROM / TO rows; the value is a range filter with the cells as typed. */
export function YmdRange({ value, onChange }: { value: Range | undefined; onChange: (r: Range | undefined) => void }) {
  const r = value ?? {};
  const set = (from: string[] | undefined, to: string[] | undefined) => {
    const min = toIso(from, false);
    const max = toIso(to, true);
    onChange(min || max ? { min, max, from, to } : undefined);
  };
  return (
    <div className="ymd-range">
      <YmdRow label={t('FROM')} value={r.from ?? cellsOf(r.min)} onChange={(v) => set(v, r.to ?? cellsOf(r.max))} />
      <YmdRow label={t('TO')} value={r.to ?? cellsOf(r.max)} onChange={(v) => set(r.from ?? cellsOf(r.min), v)} />
    </div>
  );
}

/**
 * The EVENT column's filter (user request 2026-12-02), like the contract form's event date:
 *   MATCH [📅] [Y ▾] [M ▾] [D ▾]   each optional: M 3 alone = every March event, any year
 *   FROM / TO                       a period, as on the other date columns
 */
export function EventDateFilter({ value, onChange }: { value: Range | undefined; onChange: (r: Range | undefined) => void }) {
  const r = value ?? {};
  const match = r.match ?? {};
  const picker = useRef<HTMLInputElement>(null);
  const year = new Date().getFullYear();
  const done = (next: Range) => {
    const m = next.match && (next.match.y || next.match.m || next.match.d) ? next.match : undefined;
    onChange(next.min || next.max || m ? { ...next, match: m } : undefined);
  };
  const setPart = (k: 'y' | 'm' | 'd', v: string) => done({ ...r, match: { ...match, [k]: v ? Number(v) : undefined } });
  const days = match.y && match.m ? lastDay(match.y, match.m) : 31;
  return (
    <div className="ymd-range">
      <div className="ymd-row" role="group" aria-label={t('MATCH')}>
        <span className="ymd-label">{t('MATCH')}</span>
        <select value={match.y ?? ''} onChange={(e) => setPart('y', e.target.value)} aria-label={`${t('MATCH')} Y`}>
          <option value="">Y</option>
          {Array.from({ length: year + 6 - 2017 }, (_, i) => 2017 + i).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <select value={match.m ?? ''} onChange={(e) => setPart('m', e.target.value)} aria-label={`${t('MATCH')} M`}>
          <option value="">M</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <select value={match.d ?? ''} onChange={(e) => setPart('d', e.target.value)} aria-label={`${t('MATCH')} D`}>
          <option value="">D</option>
          {Array.from({ length: days }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <button type="button" className="sm ghost ymd-cal" aria-label={t('Pick on a calendar')} onClick={() => picker.current?.showPicker?.()}>
          <CalendarDays className="ico" aria-hidden />
        </button>
        <input ref={picker} type="date" className="ymd-picker" tabIndex={-1} aria-hidden
          value={match.y && match.m && match.d ? `${match.y}-${pad(match.m)}-${pad(match.d)}` : ''}
          onChange={(e) => {
            const [y, m, d] = e.target.value ? e.target.value.split('-').map(Number) : [];
            done({ ...r, match: { y, m, d } });
          }} />
      </div>
      <YmdRange value={value} onChange={(range) => done({ ...(range ?? {}), match: r.match })} />
    </div>
  );
}
