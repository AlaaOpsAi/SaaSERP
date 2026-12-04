import {
  type Column, type ColumnDef, type ColumnFiltersState, type FilterFn, type SortingState, type VisibilityState,
  flexRender, getCoreRowModel, getFacetedRowModel, getFacetedUniqueValues, getFilteredRowModel, getSortedRowModel, useReactTable,
} from '@tanstack/react-table';
import { AlertTriangle, ArrowDown, ArrowDownAZ, ArrowUp, ArrowUpAZ, Check, ChevronDown, Filter, X } from 'lucide-react';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Booking, ContractField } from '../api';
import { money, num } from '../format';
import { t } from '../i18n';
import { YmdRange } from './DateRange';
import { StatusBadge } from './ui';

/**
 * The contract list as an Excel-like grid (customer comment 8): a filter on every column
 * (tick-list or from / to), sorting, a column chooser and a pivot. Everything happens in the
 * browser over the contracts the server sent, so it only ever shows what the person may see.
 * Column names and the standard columns follow the SYSTEM sheet of the daily report (comment 9).
 */

export type Kind = 'text' | 'number' | 'money' | 'date' | 'dates';
type Value = string | number | string[] | undefined;

export interface GridColumn {
  id: string;
  label: string;
  kind: Kind;
  /** The contract field that hides this column (Admin → Contract fields). */
  field?: ContractField;
  get: (b: Booking) => Value;
  /** How a value reads in the filter list and the pivot (defaults to the value itself). */
  fmt?: (v: Value) => string;
  cell?: (b: Booking) => ReactNode;
  /** Shown before the person picks their own columns. */
  standard?: boolean;
  /** Used only by the filter boxes, never shown as a column. */
  internal?: boolean;
  /** The header with the Excel SYSTEM sheet's line break ("\n"), when it is on 2 lines there (customer comment 11). */
  head?: string;
  /** A heading shared by side-by-side columns, shown in the totals line above them (EVENT DATE over Y | M | D). */
  group?: string;
  /** Sort by this instead of the shown value (EVENT Y sorts by the whole date). */
  sortKey?: (b: Booking) => number | undefined;
  /** Its ▾ has the FROM / TO period boxes under the tick-list (EVENT Y). */
  withRange?: boolean;
}

const blank = (v: Value) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const orUndef = (v: string | number | null | undefined): Value => (v === null || v === '' ? undefined : v);

const pad2 = (n: number) => String(n).padStart(2, '0');
/** Any part of the flexible event date (2026-12-02) is known. */
const hasEventPart = (b: Booking) => b.event_y != null || b.event_m != null || b.event_d != null;
/** Report year of the contract: the event year, or the enquiry year while it isn't known (as the server's reports). */
const yearKey = (b: Booking) => (b.event_y != null ? String(b.event_y) : b.inquiry_date?.slice(0, 4));
/** Year-month of the event (or the enquiry while no part of the event date is set), e.g. 2026-03: months as numbers. */
const monthKey = (b: Booking) => {
  if (!hasEventPart(b)) return b.inquiry_date?.slice(0, 7);
  return b.event_m != null ? `${yearKey(b)}-${pad2(b.event_m)}` : undefined;
};
/** The event date as a sortable key: 2026-12-13, or 2027-03 / 2027 while the day or month isn't known yet. */
const eventKey = (b: Booking) => {
  if (b.event_date) return ymd(b.event_date);
  if (b.event_y == null) return undefined;
  return b.event_m == null ? String(b.event_y) : `${b.event_y}-${pad2(b.event_m)}`;
};
/** One part of the event date as text for the tick-lists (blank while not known). */
const part = (v: number | null | undefined) => (v == null ? undefined : String(v));
/** The whole event date as a number for sorting: year, then month, then day (unknown parts first). */
const eventSort = (b: Booking) => (b.event_y == null ? undefined : b.event_y * 10000 + (b.event_m ?? 0) * 100 + (b.event_d ?? 0));
/** Dates as numbers, year first like the Y | M | D columns of the daily report: 2026-12-13. */
export const ymd = (v: string | null | undefined) => (v ? v.slice(0, 10) : '');
const localDay = (iso: string | null) => {
  if (!iso) return undefined;
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** DETAILS: nationality - client name - phone, then the description (CLIENT when there is no name). */
function details(b: Booking) {
  const name = [b.contact_first_name, b.contact_family_name].filter(Boolean).join(' ') || b.contact_name || b.account_name || t('CLIENT');
  return { line: [b.contact_nationality, name, b.contact_phone].filter(Boolean).join(' - '), text: b.description ?? '' };
}

export function contractColumns(o: { eventLabel: (c: string | null) => string; sourceLabel: (c: string | null) => string; fin: boolean }): GridColumn[] {
  const moneyCol = (id: string, label: string, field: ContractField, get: (b: Booking) => number | null, standard = false): GridColumn =>
    ({ id, label, kind: 'money', field, get: (b) => orUndef(get(b)), standard });
  const dateCol = (id: string, label: string, get: (b: Booking) => string | null | undefined, standard = false): GridColumn =>
    ({ id, label, kind: 'date', get: (b) => orUndef(ymd(get(b))), cell: (b) => ymd(get(b)) || '—', standard });
  return [
    { id: 'booking_no', label: 'CONTRACT ID', head: 'CONTRACT\nID', kind: 'text', get: (b) => b.booking_no, cell: (b) => <strong>{b.booking_no}</strong>, standard: true },
    { id: 'co', label: 'CO', kind: 'text', field: 'business_unit', get: (b) => orUndef(b.business_unit_code), standard: true },
    { id: 'branch', label: 'BRANCH', kind: 'text', field: 'branch', get: (b) => orUndef(b.branch), standard: true },
    {
      id: 'status', label: 'STATUS', kind: 'text', get: (b) => b.status, standard: true,
      // One line (user request 2026-11-19): the "no signed copy" warning is an icon beside the status.
      cell: (b) => <><StatusBadge status={b.status} />{b.signed_missing && <span className="flag icon-only" title={t('Signed contract missing')} aria-label={t('Signed contract missing')}><AlertTriangle className="ico" aria-hidden /></span>}</>,
    },
    // EVENT DATE as three columns, like the contract form (user request 2026-12-02): each with its own tick-list.
    { id: 'event_y', label: 'EVENT Y', head: 'Y', group: 'EVENT DATE', kind: 'text', get: (b) => part(b.event_y), sortKey: eventSort, withRange: true, standard: true },
    { id: 'event_m', label: 'EVENT M', head: 'M', group: 'EVENT DATE', kind: 'text', get: (b) => part(b.event_m), standard: true },
    { id: 'event_d', label: 'EVENT D', head: 'D', group: 'EVENT DATE', kind: 'text', get: (b) => part(b.event_d), standard: true },
    { id: 'year', label: 'Y', kind: 'text', get: yearKey },
    { id: 'month', label: 'Y | M', kind: 'text', get: (b) => monthKey(b) },
    { id: 'venue', label: 'HOTEL LOC', head: 'HOTEL\nLOC', kind: 'text', get: (b) => orUndef(b.venue_name), standard: true },
    { id: 'space', label: 'HALL AREA', head: 'HALL\nAREA', kind: 'text', get: (b) => orUndef(b.space_name ?? b.hall_text), standard: true },
    { id: 'pax', label: 'PAX UNITS', head: 'PAX\nUNITS', kind: 'number', field: 'pax', get: (b) => orUndef(b.pax), standard: true },
    { id: 'rate', label: 'RATE PP | PU', head: 'RATE\nPP | PU', kind: 'money', field: 'rate', get: (b) => orUndef(b.rate), standard: true },
    { id: 'term_days', label: 'TERM DAYS RN', head: 'TERM DAYS\nRN', kind: 'number', field: 'rate', get: (b) => orUndef(b.term_days), standard: true },
    moneyCol('contract_value', 'TOTAL CONTRACT VALUE', 'contract_value', (b) => b.contract_value, true),
    { ...moneyCol('paid', 'MONEY RECEIVED DP', 'money_received', (b) => b.paid, true), head: 'MONEY RECEIVED\nDP' },
    moneyCol('to_collect', 'CASH TO COLLECT', 'contract_value', (b) => b.diff_ctrl, true),
    { id: 'payment', label: 'PAYMENT', kind: 'text', field: 'money_received', get: (b) => orUndef(b.payment), standard: true },
    { id: 'source', label: 'SOURCE', kind: 'text', field: 'source', get: (b) => orUndef(b.source), standard: true },
    { id: 'owner', label: 'AM', kind: 'text', field: 'owner', get: (b) => orUndef(b.owner_code ?? b.owner_name), standard: true },
    {
      id: 'details', label: 'DETAILS', kind: 'text', standard: true,
      get: (b) => { const d = details(b); return `${d.line} ${d.text}`.trim(); },
      cell: (b) => { const d = details(b); return <>{d.line}{d.text && <span className="secondary"> · {d.text}</span>}</>; },
    },
    dateCol('inquiry_date', 'ENQUIRY DATE', (b) => b.inquiry_date, true),
    dateCol('last_followup', 'LAST FOLLOWUP', (b) => localDay(b.last_followup_at) ?? b.last_followup_date, true),
    { id: 'followup_text', label: 'FOLLOWUP CLIENT FEEDBACK', head: 'FOLLOWUP\nCLIENT FEEDBACK', kind: 'text', get: (b) => orUndef(b.last_followup_text), standard: true },
    dateCol('next_meeting', 'NEXT MEETING', (b) => localDay(b.next_meeting_at), true),
    { id: 'event_type', label: 'CONTRACT TYPE', kind: 'text', field: 'event_type', get: (b) => orUndef(b.event_type), fmt: (v) => (blank(v) ? '' : o.eventLabel(String(v))) },
    { id: 'nationality', label: 'COUNTRY NATIONALITY', head: 'COUNTRY\nNATIONALITY', kind: 'text', get: (b) => orUndef(b.contact_nationality ?? null) },
    { id: 'client', label: 'CLIENT', kind: 'text', get: (b) => orUndef(b.contact_name ?? b.account_name) },
    { id: 'phone', label: 'CLIENT PHONE', kind: 'text', get: (b) => orUndef(b.contact_phone) },
    { id: 'email', label: 'CLIENT EMAIL', kind: 'text', get: (b) => orUndef(b.contact_email) },
    { id: 'name', label: 'CONTRACT NAME', kind: 'text', get: (b) => b.name },
    { id: 'lost_reason', label: 'LOST REASON', kind: 'text', get: (b) => orUndef(b.lost_reason ?? b.cancel_reason) },
    dateCol('decision_due_date', 'DECISION DUE', (b) => b.decision_due_date),
    dateCol('fully_paid_date', 'FULLY PAID', (b) => b.fully_paid_date),
    // PAYMENT DEADLINE (customer comment 2026-12-04): red when it has passed and the contract is not fully paid.
    { ...dateCol('payment_deadline', 'PAYMENT DEADLINE', (b) => b.payment_deadline), head: 'PAYMENT\nDEADLINE',
      cell: (b) => (b.overdue ? <span className="overdue" title={t('Overdue: past the payment deadline and not fully paid.')}>{ymd(b.payment_deadline)}</span> : ymd(b.payment_deadline) || '—') },
    moneyCol('revenue', 'REV', 'finance', (b) => b.revenue),
    moneyCol('cost', 'COST', 'finance', (b) => b.cost),
    { ...moneyCol('gross_margin', 'GROSS MARGIN', 'finance', (b) => b.gross_margin), head: 'GROSS\nMARGIN' },
    { ...moneyCol('net_profit', 'NET PROFIT', 'finance', (b) => b.net_profit), head: 'NET\nPROFIT' },
    moneyCol('outstanding', 'CLIENT OUTSTAND.', 'finance', (b) => b.outstanding),
    { id: 'aging_days', label: 'AGING DAYS', head: 'AGING\nDAYS', kind: 'number', field: 'finance', get: (b) => orUndef(b.aging_days) },
  ];
}

/** The text shown for a value: in cells without their own look, in filter lists, pivots and exports. */
export function showValue(c: GridColumn, v: Value): string {
  if (blank(v)) return '';
  if (c.fmt) return c.fmt(v);
  if (c.kind === 'money') return money(v as number);
  if (c.kind === 'number') return num(v as number);
  if (c.kind === 'date') return ymd(String(v));
  if (Array.isArray(v)) return v.join(', ');
  return String(v);
}

/** Order of values in filter lists and pivots: statuses in workflow order, months and years in time order, the rest A → Z. */
const STATUS_ORDER = ['ENQ', 'TEN', 'DEF', 'LOS', 'CXL'];
export function compareKeys(c: GridColumn, a: string, b: string, aLabel: string, bLabel: string) {
  if ((a === '') !== (b === '')) return a === '' ? 1 : -1;
  if (c.id === 'status') return STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b);
  if (c.id === 'month' || c.id === 'year') return a.localeCompare(b);
  if (c.id === 'event_y' || c.id === 'event_m' || c.id === 'event_d') return Number(a) - Number(b);
  return aLabel.localeCompare(bLabel);
}

export type Range = { min?: string; max?: string; /** The Y | M | D cells as typed, for the date boxes. */ from?: string[]; to?: string[] };
/** EVENT Y's filter: years ticked and / or a FROM / TO period. */
export type YearFilter = { list?: string[]; range?: Range };
const rangeSet = (r?: Range) => Boolean(r && (r.min || r.max));

const inList: FilterFn<Booking> = (row, id, picked: string[]) => picked.includes(String(row.getValue(id) ?? ''));
inList.autoRemove = (v) => !Array.isArray(v) || v.length === 0;
/** Whether a value is in a FROM / TO range. Numbers compare as numbers, dates as yyyy-mm-dd text; an
 *  event date known only to the year or month (2027, 2027-03) is that whole period and matches when
 *  the period overlaps the range. */
function within(v: Value, r: Range) {
  if (blank(v)) return false;
  const s = String(v);
  const first = s.length === 4 ? `${s}-01-01` : s.length === 7 ? `${s}-01` : s;
  const last = s.length === 4 ? `${s}-12-31` : s.length === 7 ? `${s}-31` : s.slice(0, 10);
  const over = (x: string) => (typeof v === 'number' ? v >= Number(x) : last >= x);
  const under = (x: string) => (typeof v === 'number' ? v <= Number(x) : first <= x);
  return (!r.min || over(r.min)) && (!r.max || under(r.max));
}
const inRange: FilterFn<Booking> = (row, id, r: Range) => within(row.getValue<Value>(id), r);
inRange.autoRemove = (v: Range | undefined) => !rangeSet(v);
/** EVENT Y: the years ticked, and the whole event date inside the FROM / TO period. */
const yearFilter: FilterFn<Booking> = (row, id, f: YearFilter) =>
  (!f.list || f.list.includes(String(row.getValue(id) ?? ''))) && (!rangeSet(f.range) || within(eventKey(row.original), f.range!));
yearFilter.autoRemove = (f: YearFilter | undefined) => !f || (!f.list && !rangeSet(f.range));
/** A list of dates (meetings, follow-ups): any of them in the range. */
const anyInRange: FilterFn<Booking> = (row, id, r: Range) =>
  (row.getValue<string[]>(id) ?? []).some((d) => (!r.min || d >= r.min) && (!r.max || d <= r.max));
anyInRange.autoRemove = inRange.autoRemove;

export interface GridState {
  order: string[];
  visible: VisibilityState;
  sorting: SortingState;
  filters: ColumnFiltersState;
  /** Free-text search over every column, shown or not. */
  search?: string;
  /** Column widths the person dragged (px); columns not listed size to their values. */
  sizing?: Record<string, number>;
}

/**
 * Free-text search: each word typed must appear somewhere in the contract, in any column
 * (shown or hidden), as the list displays it: "jou def radisson 2026-12" narrows step by step.
 */
function searchText(columns: GridColumn[]) {
  const cache = new WeakMap<Booking, string>();
  return (b: Booking) => {
    let text = cache.get(b);
    if (text === undefined) {
      text = columns.filter((c) => c.kind !== 'dates').map((c) => {
        const v = c.get(b);
        return `${v ?? ''} ${showValue(c, v)}`;
      }).join(' ').toLowerCase();
      cache.set(b, text);
    }
    return text;
  };
}

export function useContractTable(rows: Booking[], columns: GridColumn[], state: GridState, set: (s: Partial<GridState>) => void) {
  const text = useMemo(() => searchText(columns), [columns]);
  const globalFilterFn: FilterFn<Booking> = (row, _id, q: string) => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = text(row.original);
    return words.every((w) => all.includes(w));
  };
  const defs = useMemo<ColumnDef<Booking, Value>[]>(() => columns.map((c) => ({
    id: c.id,
    accessorFn: c.get,
    header: c.label,
    meta: c,
    filterFn: c.withRange ? yearFilter : c.kind === 'text' ? inList : c.kind === 'dates' ? anyInRange : inRange,
    sortUndefined: 'last',
    sortingFn: c.sortKey
      ? (a, b) => (c.sortKey!(a.original) ?? 0) - (c.sortKey!(b.original) ?? 0)
      : c.kind === 'text' ? 'alphanumeric' : 'basic',
    cell: (ctx) => (c.cell ? c.cell(ctx.row.original) : showValue(c, ctx.getValue()) || '—'),
  })), [columns]);

  return useReactTable({
    data: rows,
    columns: defs,
    state: {
      columnOrder: state.order, columnVisibility: state.visible, sorting: state.sorting, columnFilters: state.filters,
      globalFilter: state.search ?? '',
    },

    globalFilterFn,
    getColumnCanGlobalFilter: () => true,
    onColumnOrderChange: (u) => set({ order: typeof u === 'function' ? u(state.order) : u }),
    onColumnVisibilityChange: (u) => set({ visible: typeof u === 'function' ? u(state.visible) : u }),
    onSortingChange: (u) => set({ sorting: typeof u === 'function' ? u(state.sorting) : u }),
    onColumnFiltersChange: (u) => set({ filters: typeof u === 'function' ? u(state.filters) : u }),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getRowId: (b) => b.id,
  });
}

export const metaOf = (c: Column<Booking, unknown>) => c.columnDef.meta as GridColumn;

/** Words for an active filter, for the chips above the table. */
export function describeFilter(c: GridColumn, v: unknown): string {
  const list = (vals: unknown[]) => {
    const names = vals.map((x) => showValue(c, x === '' ? undefined : (x as Value)) || t('(blank)'));
    return names.length > 3 ? t('{n} values', { n: names.length }) : names.join(', ');
  };
  if (Array.isArray(v)) return `${c.label}: ${list(v)}`;
  const f = (x?: string) => (x ? (c.kind === 'date' || c.kind === 'dates' || c.withRange ? x : showValue(c, Number(x))) : '');
  const range = (r: Range) => (r.min && r.max ? `${f(r.min)} – ${f(r.max)}` : r.min ? `≥ ${f(r.min)}` : `≤ ${f(r.max)}`);
  if (c.withRange) {
    const y = v as YearFilter;
    return `${c.label}: ${[y.list && list(y.list), rangeSet(y.range) && range(y.range!)].filter(Boolean).join(' · ')}`;
  }
  const r = v as Range;
  return r.min && r.max ? `${c.label}: ${range(r)}` : `${c.label} ${range(r)}`;
}

/** The Excel-style drop-down under a column header: sort, then a tick-list or from / to. */
export function ColumnFilter({ column, onDefault }: { column: Column<Booking, unknown>; onDefault?: () => void }) {
  const meta = metaOf(column);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [at, setAt] = useState({ top: 0, left: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const active = column.getIsFiltered();
  // Every filter (dates, number ranges, value lists) is applied with OK only, as in Excel
  // (customer comments 11 and 12). Closing without OK leaves the filter as it was.
  const isDate = meta.kind === 'date';
  const [draft, setDraft] = useState<unknown>();
  const toggle = () => setOpen((v) => { if (!v) setDraft(column.getFilterValue()); return !v; });
  const ok = () => { column.setFilterValue(draft); setOpen(false); };

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const width = 280;
    setAt({ top: r.bottom + 4, left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const scroll = (e: Event) => { if (!pop.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', scroll, true);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); window.removeEventListener('scroll', scroll, true); };
  }, [open]);

  return (
    <>
      <button ref={btn} type="button" className={`sm ghost col-filter ${active ? 'on' : ''}`} aria-label={t('Filter {col}', { col: meta.label })}
        aria-expanded={open} onClick={(e) => { e.stopPropagation(); toggle(); }}>
        {/* Like Excel: a ▾ button; once filtered it shows the filter sign. */}
        {active ? <Filter className="ico" aria-hidden /> : <ChevronDown className="ico" aria-hidden />}
      </button>
      {open && createPortal(
        <div ref={pop} className="filter-pop" role="dialog" aria-label={t('Filter {col}', { col: meta.label })} style={at}>
          <div className="row">
            <button type="button" className="sm grow" onClick={() => column.toggleSorting(false)}>
              <ArrowDownAZ className="ico" aria-hidden /> {meta.kind === 'text' ? t('A → Z') : t('Smallest first')}
            </button>
            <button type="button" className="sm grow" onClick={() => column.toggleSorting(true)}>
              <ArrowUpAZ className="ico" aria-hidden /> {meta.kind === 'text' ? t('Z → A') : t('Largest first')}
            </button>
          </div>
          {meta.withRange
            ? <YearAndRange column={column} meta={meta} search={search} setSearch={setSearch} value={draft as YearFilter | undefined} onChange={setDraft} />
            : meta.kind === 'text'
            ? <ValueList column={column} meta={meta} search={search} setSearch={setSearch} picked={draft as string[] | undefined} onChange={setDraft} />
            : isDate ? <YmdRange value={draft as Range | undefined} onChange={setDraft} />
              : <RangeFilter value={draft as Range | undefined} onChange={setDraft} />}
          {/* DEFAULT SETTINGS (customer comment 12): this column's filter and sort back to the company's standard view. */}
          {onDefault && (
            <button type="button" className="sm" onClick={() => { onDefault(); setOpen(false); }}>{t('DEFAULT SETTINGS')}</button>
          )}
          <div className="spread">
            <button type="button" className="sm ghost" disabled={!active && !draft} onClick={() => { setDraft(undefined); column.setFilterValue(undefined); }}>{t('Clear filter')}</button>
            <button type="button" className="sm primary" onClick={ok}><Check className="ico" aria-hidden /> {t('OK')}</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function ValueList({ column, meta, search, setSearch, picked, onChange }: {
  column: Column<Booking, unknown>; meta: GridColumn; search: string; setSearch: (s: string) => void;
  picked: string[] | undefined; onChange: (v: string[] | undefined) => void;
}) {
  const facets = column.getFacetedUniqueValues();
  // Every value the other filters leave, plus any already picked, A → Z as shown.
  const values = useMemo(() => {
    const keys = new Set<string>([...facets.keys()].map((k) => String(k ?? '')));
    const applied = column.getFilterValue() as string[] | YearFilter | undefined;
    for (const v of (Array.isArray(applied) ? applied : applied?.list) ?? []) keys.add(v);
    return [...keys].filter((k) => k !== '\u0000none')
      .map((k) => ({ key: k, label: showValue(meta, k === '' ? undefined : k) || t('(blank)'), count: facets.get(k === '' ? undefined : k) ?? 0 }))
      .sort((a, b) => compareKeys(meta, a.key, b.key, a.label, b.label));
  }, [facets, column, meta]);
  const isOn = (k: string) => !picked || picked.includes(k);
  const shown = values.filter((v) => v.label.toLowerCase().includes(search.toLowerCase()));
  const setPicked = (next: string[]) => onChange(next.length === values.length ? undefined : next.length ? next : ['\u0000none']);
  const toggle = (k: string) => setPicked(isOn(k) ? values.map((v) => v.key).filter((x) => isOn(x) && x !== k) : [...values.map((v) => v.key).filter(isOn), k]);
  const allShown = shown.every((v) => isOn(v.key));

  return (
    <>
      <input type="search" placeholder={t('Search…')} value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
      <label className="check facet-all">
        <input type="checkbox" checked={allShown} onChange={() => {
          const keys = new Set(shown.map((v) => v.key));
          setPicked(allShown ? values.map((v) => v.key).filter((k) => isOn(k) && !keys.has(k)) : [...new Set([...values.map((v) => v.key).filter(isOn), ...keys])]);
        }} />
        {search ? t('All matching') : t('Select all')}
      </label>
      <div className="facet-list">
        {shown.slice(0, 400).map((v) => (
          <label key={v.key} className="check">
            <input type="checkbox" checked={isOn(v.key)} onChange={() => toggle(v.key)} />
            <span className="grow">{v.label}</span><span className="small muted">{v.count}</span>
          </label>
        ))}
        {shown.length === 0 && <div className="small muted">{t('No values')}</div>}
        {shown.length > 400 && <div className="small muted">{t('Type to find more…')}</div>}
      </div>
    </>
  );
}

/** EVENT Y's ▾: the years as a tick-list, and under it the FROM / TO period boxes; OK applies both. */
function YearAndRange({ column, meta, search, setSearch, value, onChange }: {
  column: Column<Booking, unknown>; meta: GridColumn; search: string; setSearch: (s: string) => void;
  value: YearFilter | undefined; onChange: (v: YearFilter | undefined) => void;
}) {
  const set = (next: YearFilter) => onChange(next.list || rangeSet(next.range) ? next : undefined);
  return (
    <>
      <ValueList column={column} meta={meta} search={search} setSearch={setSearch} picked={value?.list}
        onChange={(list) => set({ ...value, list })} />
      <YmdRange value={value?.range} onChange={(range) => set({ ...value, range })} />
    </>
  );
}

function RangeFilter({ value, onChange }: { value: Range | undefined; onChange: (r: Range | undefined) => void }) {
  const r = value ?? {};
  const type = 'number';
  const set = (k: keyof Range, v: string) => {
    const next = { ...r, [k]: v };
    onChange((next.min ?? '') === '' && (next.max ?? '') === '' ? undefined : next);
  };
  return (
    <div className="range-filter">
      <label>{t('From')}<input type={type} value={r.min ?? ''} onChange={(e) => set('min', e.target.value)} autoFocus /></label>
      <label>{t('To')}<input type={type} value={r.max ?? ''} onChange={(e) => set('max', e.target.value)} /></label>
    </div>
  );
}

/** Show / hide and reorder the columns. */
export function ColumnChooser({ columns, state, set, onReset }: { columns: GridColumn[]; state: GridState; set: (s: Partial<GridState>) => void; onReset: () => void }) {
  columns = columns.filter((c) => !c.internal);
  const byId = new Map(columns.map((c) => [c.id, c]));
  const order = [...state.order.filter((id) => byId.has(id)), ...columns.map((c) => c.id).filter((id) => !state.order.includes(id))];
  const move = (i: number, d: number) => {
    const next = [...order];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set({ order: next });
  };
  return (
    <div className="stack">
      <p className="small secondary">{t('Tick the columns to show; the arrows change their order.')}</p>
      {/* Select all / none (customer comment 11); CONTRACT ID always stays. */}
      <label className="check chooser-all">
        <input type="checkbox" checked={order.every((id) => state.visible[id] !== false)}
          ref={(el) => { if (el) el.indeterminate = order.some((id) => state.visible[id] !== false) && !order.every((id) => state.visible[id] !== false); }}
          onChange={(e) => set({ visible: Object.fromEntries(order.map((id) => [id, e.target.checked || id === 'booking_no'])) })} />
        <strong>{t('Select all')}</strong>
      </label>
      <div className="chooser-list">
        {order.map((id, i) => (
          <div key={id} className="chooser-row">
            <label className="check grow">
              <input type="checkbox" checked={state.visible[id] !== false} onChange={(e) => set({ visible: { ...state.visible, [id]: e.target.checked } })} />
              {byId.get(id)!.label}
            </label>
            <button type="button" className="sm ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('Move up')}><ArrowUp className="ico" aria-hidden /></button>
            <button type="button" className="sm ghost" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={t('Move down')}><ArrowDown className="ico" aria-hidden /></button>
          </div>
        ))}
      </div>
      <div><button type="button" className="sm" onClick={onReset}><X className="ico" aria-hidden /> {t('Default columns')}</button></div>
    </div>
  );
}

/** Columns shown before the person chooses: the standard set, in the standard order. */
export function standardLayout(columns: GridColumn[]): Pick<GridState, 'order' | 'visible'> {
  return { order: columns.map((c) => c.id), visible: Object.fromEntries(columns.map((c) => [c.id, !!c.standard && !c.internal])) };
}

export { flexRender };
