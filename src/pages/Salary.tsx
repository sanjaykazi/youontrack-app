import React from 'react';
import { useLocalList } from '../lib/hooks';
import { formatCurrency } from '../lib/finance';

// Local storage key: salary:payroll
// Each entry represents one payroll item (monthly salary, bonus, RSU vest, etc.)

type PayrollType = 'Base' | 'Bonus' | 'RSU' | 'Other';

type Payroll = {
  date: string; // YYYY-MM-DD
  employer: string;
  type: PayrollType;
  gross: string; // total credited before deductions
  taxTDS: string; // tax deducted at source
  empPF: string; // employee PF (deducted from payslip)
  otherDeductions: string; // insurance, professional tax, etc.
  reimbursements: string; // reimbursements added back to net
  notes?: string;
};

function parseNum(s: string | number | undefined): number {
  if (typeof s === 'number') return isFinite(s) ? s : 0;
  const n = parseFloat(String(s || ''));
  return isFinite(n) ? n : 0;
}

function netOf(p: Payroll): number {
  const gross = parseNum(p.gross);
  const tax = parseNum(p.taxTDS);
  const epf = parseNum(p.empPF);
  const other = parseNum(p.otherDeductions);
  const reimb = parseNum(p.reimbursements);
  return Math.max(0, gross - tax - epf - other + reimb);
}

type YearMode = 'calendar' | 'fy'; // fy = Financial Year (Apr-Mar)

function bucketStartYear(d: Date, mode: YearMode): number {
  if (mode === 'calendar') return d.getFullYear();
  // FY starts in April; months >= 3 belong to current FY starting that year
  return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
}

function bucketLabel(startYear: number, mode: YearMode): string {
  if (mode === 'calendar') return String(startYear);
  const nextYY = String((startYear + 1) % 100).padStart(2, '0');
  return `FY ${startYear}-${nextYY}`;
}

function monthIndexInBucket(d: Date, mode: YearMode): number {
  return mode === 'calendar' ? d.getMonth() : (d.getMonth() + 12 - 3) % 12; // Apr -> 0
}

function currentBucket(mode: YearMode) {
  const now = new Date();
  const start = bucketStartYear(now, mode);
  const idx = monthIndexInBucket(now, mode);
  return { start, idx };
}

type Bucket = {
  startYear: number;
  label: string;
  grossMonthly: number[]; // length 12
  taxMonthly: number[]; // length 12
  netMonthly: number[]; // length 12
  bonusTotal: number;
  reimburseTotal: number;
  otherDedTotal: number; // epf + otherDeductions
};

function buildBuckets(items: Payroll[], mode: YearMode, employerFilter: string | 'All'): Bucket[] {
  const map = new Map<number, Bucket>();
  for (const p of items) {
    if (employerFilter !== 'All' && p.employer.trim() !== employerFilter) continue;
    const d = new Date(p.date || new Date().toISOString().slice(0, 10));
    const startYear = bucketStartYear(d, mode);
    const idx = monthIndexInBucket(d, mode);
    let b = map.get(startYear);
    if (!b) {
      b = {
        startYear,
        label: bucketLabel(startYear, mode),
        grossMonthly: Array(12).fill(0),
        taxMonthly: Array(12).fill(0),
        netMonthly: Array(12).fill(0),
        bonusTotal: 0,
        reimburseTotal: 0,
        otherDedTotal: 0,
      };
      map.set(startYear, b);
    }
    const gross = parseNum(p.gross);
    const tax = parseNum(p.taxTDS);
    const epf = parseNum(p.empPF);
    const other = parseNum(p.otherDeductions);
    const reimb = parseNum(p.reimbursements);
    const net = Math.max(0, gross - tax - epf - other + reimb);
    b.grossMonthly[idx] += gross;
    b.taxMonthly[idx] += tax;
    b.netMonthly[idx] += net;
    if (p.type === 'Bonus') b.bonusTotal += gross;
    b.reimburseTotal += reimb;
    b.otherDedTotal += epf + other;
  }
  return Array.from(map.values()).sort((a, b) => b.startYear - a.startYear);
}

function sumUpTo(arr: number[], lastIdxInclusive: number) {
  return arr.reduce((acc, n, i) => acc + (i <= lastIdxInclusive ? n : 0), 0);
}

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        {right}
      </div>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export default function Salary() {
  const payroll = useLocalList<Payroll>('salary:payroll', []);
  const [mode, setMode] = React.useState<YearMode>('calendar');

  const employers = React.useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of payroll.items) set.add((p as any).employer?.trim() || '');
    return Array.from(set).filter(Boolean) as (string | 'All')[];
  }, [payroll.items]);
  const [employer, setEmployer] = React.useState<string | 'All'>(employers[0] || 'All');
  React.useEffect(() => { if (!employers.includes(employer)) setEmployer('All'); }, [employers]);

  const buckets = React.useMemo(() => buildBuckets(payroll.items as any, mode, employer), [payroll.items, mode, employer]);
  const nowInfo = currentBucket(mode);
  const current = buckets.find(b => b.startYear === nowInfo.start) || buckets[0];

  const ytdGross = current ? sumUpTo(current.grossMonthly, current.startYear === nowInfo.start ? nowInfo.idx : 11) : 0;
  const ytdTax = current ? sumUpTo(current.taxMonthly, current.startYear === nowInfo.start ? nowInfo.idx : 11) : 0;
  const ytdNet = current ? sumUpTo(current.netMonthly, current.startYear === nowInfo.start ? nowInfo.idx : 11) : 0;
  const effTaxRate = ytdGross > 0 ? ytdTax / ytdGross : 0;
  const avgMonthlyNet = current ? ytdNet / ((current.startYear === nowInfo.start ? nowInfo.idx : 11) + 1) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Salary & Taxes</h1>
        <div className="inline-flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2"><span className="text-gray-600">Year mode</span>
            <select className="rounded-md border px-2 py-1" value={mode} onChange={(e)=> setMode(e.target.value as YearMode)}>
              <option value="calendar">Calendar year (Jan-Dec)</option>
              <option value="fy">Financial year (Apr-Mar)</option>
            </select>
          </label>
          <label className="flex items-center gap-2"><span className="text-gray-600">Employer</span>
            <select className="rounded-md border px-2 py-1" value={employer} onChange={(e)=> setEmployer(e.target.value as any)}>
              {employers.map((em)=> (<option key={em} value={em}>{em}</option>))}
            </select>
          </label>
        </div>
      </div>

      <Section title="Add payroll entry">
        <PayrollForm onAdd={(p)=> payroll.add(p)} />
      </Section>

      <Section title="This year summary" right={<span className="text-sm text-gray-500">{current ? current.label : '—'}</span>}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPI label="Gross (YTD)" value={formatCurrency(ytdGross)} />
          <KPI label="Tax paid (YTD)" value={formatCurrency(ytdTax)} accent="text-red-600" />
          <KPI label="Net received (YTD)" value={formatCurrency(ytdNet)} />
          <KPI label="Effective tax rate" value={`${Math.round(effTaxRate * 100)}%`} />
          {current && <KPI label="Other deductions (YTD)" value={formatCurrency(current.otherDedTotal)} />}
          {current && <KPI label="Reimbursements (YTD)" value={formatCurrency(current.reimburseTotal)} />}
          <KPI label="Avg monthly net" value={formatCurrency(avgMonthlyNet)} />
          {current && <KPI label="Bonuses" value={formatCurrency(current.bonusTotal)} />}
        </div>

        {/* Visuals */}
        {current && (
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MonthlyStackedBars gross={current.grossMonthly} tax={current.taxMonthly} label={current.label} />
            <DonutTax value={ytdTax} total={ytdGross} />
          </div>
        )}
      </Section>

      <Section title="Yearly rollup">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-4">Year</th>
                <th className="py-2 pr-4">Gross</th>
                <th className="py-2 pr-4">Tax</th>
                <th className="py-2 pr-4">Net</th>
                <th className="py-2 pr-4">Tax rate</th>
                <th className="py-2 pr-4">Bonuses</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b)=>{
                const gross = b.grossMonthly.reduce((a,b)=>a+b,0);
                const tax = b.taxMonthly.reduce((a,b)=>a+b,0);
                const net = b.netMonthly.reduce((a,b)=>a+b,0);
                const rate = gross>0 ? Math.round((tax/gross)*100) : 0;
                return (
                  <tr key={b.label} className="border-t">
                    <td className="py-2 pr-4">{b.label}</td>
                    <td className="py-2 pr-4">{formatCurrency(gross)}</td>
                    <td className="py-2 pr-4 text-red-600">{formatCurrency(tax)}</td>
                    <td className="py-2 pr-4">{formatCurrency(net)}</td>
                    <td className="py-2 pr-4">{rate}%</td>
                    <td className="py-2 pr-4">{formatCurrency(b.bonusTotal)}</td>
                  </tr>
                );
              })}
              {buckets.length === 0 && (
                <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={6}>No payroll records yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="All entries">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Employer</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Gross</th>
                <th className="py-2 pr-3">Tax</th>
                <th className="py-2 pr-3">Emp PF</th>
                <th className="py-2 pr-3">Other Ded</th>
                <th className="py-2 pr-3">Reimb</th>
                <th className="py-2 pr-3">Net</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {payroll.items.map((p: any) => (
                <tr key={p.id} className="border-t">
                  <td className="py-2 pr-3">{p.date}</td>
                  <td className="py-2 pr-3">{p.employer}</td>
                  <td className="py-2 pr-3">{p.type}</td>
                  <td className="py-2 pr-3">{formatCurrency(parseNum(p.gross))}</td>
                  <td className="py-2 pr-3 text-red-600">{formatCurrency(parseNum(p.taxTDS))}</td>
                  <td className="py-2 pr-3">{formatCurrency(parseNum(p.empPF))}</td>
                  <td className="py-2 pr-3">{formatCurrency(parseNum(p.otherDeductions))}</td>
                  <td className="py-2 pr-3">{formatCurrency(parseNum(p.reimbursements))}</td>
                  <td className="py-2 pr-3 font-medium tabular-nums">{formatCurrency(netOf(p))}</td>
                  <td className="py-2 text-right"><button className="text-red-600" onClick={()=> payroll.remove(p.id)}>Delete</button></td>
                </tr>
              ))}
              {payroll.items.length === 0 && (
                <tr><td className="py-2 pr-3 text-sm text-gray-500" colSpan={10}>No entries yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function KPI({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className={`mt-1 text-lg font-semibold ${accent||''}`}>{value}</div>
    </div>
  );
}

function PayrollForm({ onAdd }: { onAdd: (p: Payroll) => void }) {
  const [f, s] = React.useState<Payroll>({
    date: new Date().toISOString().slice(0,10),
    employer: '',
    type: 'Base',
    gross: '',
    taxTDS: '',
    empPF: '',
    otherDeductions: '',
    reimbursements: '',
    notes: '',
  });
  const [showMore, setShowMore] = React.useState(false);

  const previewNet = React.useMemo(() => {
    const gross = parseNum(f.gross);
    const tax = parseNum(f.taxTDS);
    const epf = parseNum(f.empPF);
    const other = parseNum(f.otherDeductions);
    const reimb = parseNum(f.reimbursements);
    return Math.max(0, gross - tax - epf - other + reimb);
  }, [f]);

  const inputCls = 'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200';
  const labelCls = 'text-xs font-medium text-gray-600';

  return (
    <div className="space-y-3">
      {/* Essentials */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <label className="block md:col-span-2"><span className={labelCls}>Date</span>
          <input type="date" className={inputCls} value={f.date} onChange={(e)=> s({ ...f, date: e.target.value })} />
        </label>
        <label className="block md:col-span-4"><span className={labelCls}>Employer</span>
          <input className={inputCls} placeholder="Company name" value={f.employer} onChange={(e)=> s({ ...f, employer: e.target.value })} />
        </label>
        <div className="md:col-span-3">
          <div className={labelCls}>Type</div>
          <TypeSegmented value={f.type} onChange={(val)=> s({ ...f, type: val })} />
        </div>
        <label className="block md:col-span-2"><span className={labelCls}>Gross (₹)</span>
          <input type="text" inputMode="decimal" pattern="[0-9]*\\.?[0-9]*" className={`${inputCls} text-right tabular-nums`} placeholder="e.g. 120000" value={f.gross} onChange={(e)=> s({ ...f, gross: e.target.value })} />
        </label>
        <label className="block md:col-span-1"><span className={labelCls}>TDS (₹)</span>
          <input type="text" inputMode="decimal" pattern="[0-9]*\\.?[0-9]*" className={`${inputCls} text-right tabular-nums`} placeholder="0" value={f.taxTDS} onChange={(e)=> s({ ...f, taxTDS: e.target.value })} />
        </label>
      </div>

      {/* Inline preview + details toggle */}
      <div className="flex items-center justify-between text-sm">
        <div className="text-gray-600">Net:&nbsp;
          <span className="font-semibold text-gray-900">₹ {new Intl.NumberFormat('en-IN').format(Math.round(previewNet))}</span>
        </div>
        <button type="button" className="rounded-md border px-2.5 py-1 hover:bg-indigo-50" onClick={()=> setShowMore(!showMore)}>
          {showMore ? 'Hide details' : 'Add details'}
        </button>
      </div>

      {/* Advanced: deductions and reimbursements */}
      {showMore && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <label className="block md:col-span-2"><span className={labelCls}>Employee PF (₹)</span>
            <input type="text" inputMode="decimal" pattern="[0-9]*\\.?[0-9]*" className={`${inputCls} text-right tabular-nums`} placeholder="0" value={f.empPF} onChange={(e)=> s({ ...f, empPF: e.target.value })} />
          </label>
          <label className="block md:col-span-2"><span className={labelCls}>Other deductions (₹)</span>
            <input type="text" inputMode="decimal" pattern="[0-9]*\\.?[0-9]*" className={`${inputCls} text-right tabular-nums`} placeholder="0" value={f.otherDeductions} onChange={(e)=> s({ ...f, otherDeductions: e.target.value })} />
          </label>
          <label className="block md:col-span-2"><span className={labelCls}>Reimbursements (₹)</span>
            <input type="text" inputMode="decimal" pattern="[0-9]*\\.?[0-9]*" className={`${inputCls} text-right tabular-nums`} placeholder="0" value={f.reimbursements} onChange={(e)=> s({ ...f, reimbursements: e.target.value })} />
          </label>
          <label className="block md:col-span-6"><span className={labelCls}>Notes</span>
            <input className={inputCls} placeholder="Optional notes" value={f.notes||''} onChange={(e)=> s({ ...f, notes: e.target.value })} />
          </label>
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button className="rounded-md border px-3 py-2 text-sm" onClick={()=> s({ date: new Date().toISOString().slice(0,10), employer: f.employer, type: 'Base', gross: '', taxTDS: '', empPF: '', otherDeductions: '', reimbursements: '', notes: '' })}>Clear</button>
        <button className="rounded-md bg-black px-4 py-2 text-white" onClick={()=> {
          if (!f.date || !f.employer || !f.gross) return;
          onAdd(f);
          s({ date: new Date().toISOString().slice(0,10), employer: f.employer, type: f.type, gross: '', taxTDS: '', empPF: '', otherDeductions: '', reimbursements: '', notes: '' });
        }}>Add entry</button>
      </div>
    </div>
  );
}

function TypeSegmented({ value, onChange }: { value: PayrollType; onChange: (v: PayrollType) => void }) {
  const opts: PayrollType[] = ['Base', 'Bonus', 'RSU', 'Other'];
  return (
    <div className="inline-flex rounded-md border bg-white p-0.5 text-sm">
      {opts.map((o)=> (
        <button key={o} type="button" onClick={()=> onChange(o)}
          className={`px-2.5 py-1 rounded-md ${value===o ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-indigo-50'}`}>{o}</button>
      ))}
    </div>
  );
}

function MonthlyStackedBars({ gross, tax, label }: { gross: number[]; tax: number[]; label: string }) {
  const net = gross.map((g, i) => Math.max(0, g - (tax[i] || 0)));
  const maxGross = Math.max(1, ...gross);
  const W = 12 * 20 + 40; // bar+gap width
  const H = 140;
  const left = 20;
  const bottom = 22;
  const barW = 12;
  const gap = 8;
  const months = ['J','F','M','A','M','J','J','A','S','O','N','D'];

  const bars = gross.map((g, i) => {
    const x = left + i * (barW + gap);
    const hGross = (g / maxGross) * (H - bottom - 10);
    const hTax = ((tax[i] || 0) / maxGross) * (H - bottom - 10);
    const hNet = Math.max(0, hGross - hTax);
    const yTax = H - bottom - hTax;
    const yNet = yTax - hNet;
    return { x, hGross, hTax, hNet, yTax, yNet };
  });

  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 text-sm text-gray-600">Monthly gross split into tax (red) + net (blue) — {label}</div>
      <svg width={W} height={H} className="max-w-full">
        {/* Axis line */}
        <line x1={left-10} y1={H-bottom} x2={W-10} y2={H-bottom} stroke="#e5e7eb" />
        {bars.map((b, i) => (
          <g key={i}>
            {/* tax segment */}
            <rect x={b.x} y={b.yTax} width={barW} height={b.hTax} fill="#fca5a5" />
            {/* net segment */}
            <rect x={b.x} y={b.yNet} width={barW} height={b.hNet} fill="#93c5fd" />
            {/* month label */}
            <text x={b.x + barW/2} y={H-6} textAnchor="middle" fontSize={10} fill="#6b7280">{months[i]}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function DonutTax({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? value / total : 0;
  const size = 160;
  const r = 64;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(1, Math.max(0, pct)));
  const center = size / 2;
  return (
    <div className="flex items-center justify-center rounded-lg border p-3">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={center} cy={center} r={r} stroke="#e5e7eb" strokeWidth={16} fill="none" />
        <circle cx={center} cy={center} r={r} stroke="#f87171" strokeWidth={16} fill="none" strokeDasharray={`${c} ${c}`} strokeDashoffset={offset} transform={`rotate(-90 ${center} ${center})`} />
        <text x={center} y={center-8} textAnchor="middle" fontSize={18} className="fill-current" fill="#111827">{Math.round(pct*100)}%</text>
        <text x={center} y={center+16} textAnchor="middle" fontSize={12} fill="#6b7280">Tax rate</text>
      </svg>
    </div>
  );
}
