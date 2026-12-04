import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { Lookup, Status } from '../api';
import { statusLabel } from '../format';
import { lookupLabel, t } from '../i18n';

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`badge ${status}`}>
      <span className="dot" aria-hidden />
      {statusLabel(status)}
    </span>
  );
}

export function Kpi({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub !== undefined && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`field ${className ?? ''}`}>
      {label}
      {children}
    </label>
  );
}

/** Like Field, for widgets with several controls (a <label> would send every click to the first one). */
export function FieldGroup({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`field ${className ?? ''}`} role="group" aria-label={label}>
      <span>{label}</span>
      {children}
    </div>
  );
}

/**
 * Dialog. With `dirty`, closing (✕, Esc, clicking outside or Cancel via `guard`) asks
 * before throwing away unsaved changes.
 */
export function Modal({ title, onClose, children, footer, dirty, wide }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; dirty?: boolean; wide?: boolean;
}) {
  const close = () => { if (!dirty || confirm(t('Discard your changes?'))) onClose(); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="modal-back animate-in fade-in duration-200" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`modal${wide ? ' wide' : ''} animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200 ease-out`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="ghost" onClick={close} aria-label={t("Close")}><X className="size-4" aria-hidden /></button>
        </header>
        <div className="body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

/** Ask before discarding unsaved changes (for Cancel buttons). */
export const confirmDiscard = (dirty: boolean, close: () => void) => () => { if (!dirty || confirm(t('Discard your changes?'))) close(); };

/** True once a form differs from what it started with. */
export function useDirty(form: unknown) {
  const [start] = useState(() => JSON.stringify(form));
  return JSON.stringify(form) !== start;
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <div className="alert">{(error as Error).message}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([key, label]) => (
        <button key={key} role="tab" aria-selected={value === key} className={value === key ? 'active' : ''} onClick={() => onChange(key)}>
          {t(label)}
        </button>
      ))}
    </div>
  );
}

export function LookupSelect({ options, value, onChange, placeholder = '—', disabled }: {
  options: Lookup[] | undefined; value: string | null | undefined; onChange: (v: string | null) => void; placeholder?: string; disabled?: boolean;
}) {
  const active = (options ?? []).filter((o) => o.is_active || o.code === value);
  const known = active.some((o) => o.code === value);
  return (
    <select value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{placeholder}</option>
      {value && !known && <option value={value}>{value}</option>}
      {active.map((o) => <option key={o.id} value={o.code}>{lookupLabel(o)}</option>)}
    </select>
  );
}

/** Local form state initialised from (and reset with) a source object. */
export function useForm<T extends object>(initial: T) {
  const [form, setForm] = useState<T>(initial);
  const set = <K extends keyof T>(key: K) => (value: T[K]) => setForm((f) => ({ ...f, [key]: value }));
  const bind = <K extends keyof T>(key: K) => ({
    value: (form[key] ?? '') as string,
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value === '' ? null : e.target.value })),
  });
  const bindNum = <K extends keyof T>(key: K) => ({
    type: 'number' as const,
    step: 'any',
    value: form[key] === null || form[key] === undefined ? '' : String(form[key]),
    onChange: (e: { target: { value: string } }) =>
      setForm((f) => ({ ...f, [key]: e.target.value === '' ? null : Number(e.target.value) })),
  });
  return { form, setForm, set, bind, bindNum };
}

export const Icon = {
  home: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>,
  dashboard: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>,
  bookings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>,
  diary: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/></svg>,
  activities: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>,
  clients: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/></svg>,
  finance: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  cover: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="8" cy="8" r="3.5"/><path d="M2 20c0-3.3 2.7-6 6-6 1.6 0 3 .6 4 1.6"/><path d="M15 12h7M19 9l3 3-3 3"/></svg>,
  settings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>,
};

/** Table rows that pulse while a list loads, in place of "Loading…". */
export function SkeletonRows({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} aria-hidden="true">
          {Array.from({ length: cols }, (_, c) => (
            <td key={c}><Skeleton className="h-3.5" style={{ width: `${45 + ((r * 7 + c * 13) % 45)}%` }} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** A card-shaped placeholder for a page that is loading. */
export function SkeletonPage() {
  return (
    <div className="stack" aria-busy="true" aria-label={t('Loading…')}>
      <Skeleton className="h-7 w-64" />
      <div className="card grid gap-3"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-40 w-full" /></div>
    </div>
  );
}
