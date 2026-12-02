import { CalendarDays } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { t } from '../i18n';

type Part = number | null | undefined;
export interface EventDateValue { event_y: Part; event_m: Part; event_d: Part }

const pad = (n: number) => String(n).padStart(2, '0');

/** True when Y / M / D are all known but don't make a real day (e.g. 31 Feb). */
export function impossibleDay(v: EventDateValue): boolean {
  const { event_y: y, event_m: m, event_d: d } = v;
  if (y == null || m == null || d == null) return false;
  return new Date(Date.UTC(y, m - 1, d)).getUTCMonth() !== m - 1;
}

/**
 * Flexible event date (user request 2026-12-02): a calendar button on the left fills Y, M and D at
 * once when the real date is known; each box can also be filled or cleared alone, e.g. only the
 * year while the client decides.
 */
export function EventDateInput({ value, onChange, label }: {
  value: EventDateValue; onChange: (v: EventDateValue) => void; label: string;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const day = useRef<HTMLSelectElement>(null);
  const { event_y: y, event_m: m, event_d: d } = value;
  const bad = impossibleDay(value);
  const full = y != null && m != null && d != null && !bad ? `${y}-${pad(m)}-${pad(d)}` : '';

  // The form can't be saved with a day that doesn't exist in that month.
  useEffect(() => { day.current?.setCustomValidity(bad ? t("This day doesn't exist in that month.") : ''); }, [bad]);

  const open = () => {
    const el = picker.current;
    if (!el) return;
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  };
  const part = (k: keyof EventDateValue) => (e: React.ChangeEvent<HTMLSelectElement>) =>
    onChange({ ...value, [k]: e.target.value === '' ? null : Number(e.target.value) });
  const now = new Date().getFullYear();
  const years = Array.from({ length: now + 6 - 2017 }, (_, i) => 2017 + i);
  if (y != null && !years.includes(y)) years.push(y), years.sort((a, b) => a - b);
  const days = y != null && m != null ? new Date(y, m, 0).getDate() : 31;

  // Like the Y | M | D date filter (customer comment 13): [📅] [Y ▾] [M ▾] [D ▾], months as numbers.
  return (
    <div className="ymd-input" role="group" aria-label={label}>
      <span className="ymd-pick">
        <button type="button" className="sm" onClick={open} title={t('Pick the full date')} aria-label={t('Pick the full date')}>
          <CalendarDays className="ico" aria-hidden />
        </button>
        <input ref={picker} type="date" tabIndex={-1} aria-hidden value={full}
          onChange={(e) => {
            const [py, pm, pd] = e.target.value ? e.target.value.split('-').map(Number) : [null, null, null];
            onChange({ event_y: py, event_m: pm, event_d: pd });
          }} />
      </span>
      <select className="ymd-y" aria-label={t('Year')} value={y ?? ''} onChange={part('event_y')}>
        <option value="">Y</option>
        {years.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select className="ymd-md" aria-label={t('Month')} value={m ?? ''} onChange={part('event_m')}>
        <option value="">M</option>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select ref={day} className="ymd-md" aria-label={t('Day')} value={d ?? ''} onChange={part('event_d')}>
        <option value="">D</option>
        {Array.from({ length: Math.max(days, d ?? 0) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </div>
  );
}
