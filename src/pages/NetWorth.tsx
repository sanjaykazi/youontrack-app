import React from 'react';
import { useLocalList, useLocalState } from '../lib/hooks';
import { formatCurrency } from '../lib/finance';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

type Asset = { name: string; type: string; value: string; note?: string };
type Liability = { name: string; type: string; outstanding: string; interest?: string; emi?: string; due?: string; note?: string };
type Snapshot = { date: string; assets: string; liabilities: string };
type Policy = { policyType: 'Health'|'Term'|'Other'; insurer?: string; name: string; coverage: string; premium: string; renewal: string; note?: string };

// Linked data types
type Investment = { class: string; instrument: string; amount: string; value: string; returnPct: string };
type Loan = { name: string; type: string; principal: string; annualRatePct: string; tenureMonths: string; startMonth: string; dueDay: string; emi: string };

export default function NetWorth() {
  // Current items
  const assets = useLocalList<Asset>('wealth:assets', []);
  const liabilities = useLocalList<Liability>('wealth:liabilities', []);
  const policies = useLocalList<Policy>('wealth:policies', []);
  const snapshots = useLocalList<Snapshot>('fin:net', []);

  // Linked sources
  const investments = useLocalList<Investment>('fin:invest', []);
  const loans = useLocalList<Loan>('loan:list', []);

  // Emergency fund and term suggestions
  const [healthSuggested, setHealthSuggested] = useLocalState<number>('wealth:healthSuggested', 1000000); // ₹10L default
  const [termFactor, setTermFactor] = useLocalState<number>('wealth:termFactor', 12); // 12x annual income

  // Current sums
  const manualAssetsTotal = sum(assets.items.map(a => a.value));
  const manualLiabsTotal = sum(liabilities.items.map(l => l.outstanding));

  const linkedInvestmentTotal = investments.items.reduce((s, it) => s + (parseFloat(it.value || it.amount || '0') || 0), 0);

  const loanOutstandingTotal = loans.items.reduce((s, it) => s + computeOutstanding(it), 0);

  const totalAssets = manualAssetsTotal + linkedInvestmentTotal;
  const totalLiabs = manualLiabsTotal + loanOutstandingTotal;
  const netNow = totalAssets - totalLiabs;

  // Plan-based EF
  const plan = readPlan();
  const monthlyLiving = (plan?.essentialExpensesMonthly || 0) + (plan?.discretionaryExpensesMonthly || 0);
  const efTargetMonths = plan?.targetEmergencyFundMonths || 6;
  const efTarget = monthlyLiving * efTargetMonths;
  const efHave = plan?.liquidSavings || 0;
  const efCoverageMonths = monthlyLiving ? efHave / monthlyLiving : 0;
  const efGap = Math.max(0, efTarget - efHave);
  const efPct = efTarget ? Math.min(100, Math.round((efHave / efTarget) * 100)) : 0;

  // Insurance coverage
  const healthCoverage = policies.items.filter(p => p.policyType==='Health').reduce((s,p)=> s + parseFloat(p.coverage||'0')||0, 0);
  const healthGap = Math.max(0, (healthSuggested as number) - healthCoverage);

  const annualIncome = (plan?.grossIncomeMonthly || plan?.netIncomeMonthly || 0) * 12;
  const termSuggested = Math.round((termFactor as number) * annualIncome);
  const termCoverage = policies.items.filter(p => p.policyType==='Term').reduce((s,p)=> s + parseFloat(p.coverage||'0')||0, 0);
  const termGap = Math.max(0, termSuggested - termCoverage);

  // Upcoming renewals
  const today = new Date().toISOString().slice(0,10);
  const upcoming = policies.items
    .filter(p => (p.renewal||'') >= today)
    .slice()
    .sort((a,b)=> (a.renewal||'').localeCompare(b.renewal||''))
    .slice(0,5);

  // Net worth snapshots trend
  const netSeries = snapshots.items.slice().sort((a,b)=> (a.date||'').localeCompare(b.date||'')).map(s => (parseFloat(s.assets||'0')||0) - (parseFloat(s.liabilities||'0')||0));
  const netLabels = snapshots.items.slice().sort((a,b)=> (a.date||'').localeCompare(b.date||'')).map(s => s.date || '');

  function addAsset(a: Asset) { assets.add(a); }
  function addLiability(l: Liability) { liabilities.add(l); }
  function addPolicy(p: Policy) { policies.add(p); }

  function snapshotNow() {
    const rec: Snapshot = { date: new Date().toISOString().slice(0,10), assets: String(totalAssets), liabilities: String(totalLiabs) };
    snapshots.add(rec);
  }

  function exportNetCsv() {
    const rows = [['date','assets','liabilities','net']];
    for (const s of snapshots.items) {
      const a = parseFloat(s.assets||'0')||0; const l = parseFloat(s.liabilities||'0')||0;
      rows.push([s.date||'', String(a), String(l), String(a-l)]);
    }
    downloadCsv(rows, 'networth-snapshots.csv');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Net Worth & Policy Tracker</h1>

      <Section title="Summary">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card title="Net worth now" value={formatCurrency(netNow)} subtitle={`${formatCurrency(totalAssets)} assets • ${formatCurrency(totalLiabs)} liabilities`} />
          <Card title="EF coverage" value={`${efCoverageMonths.toFixed(1)} / ${efTargetMonths} mo`} subtitle={`Have ${formatCurrency(efHave)} • Target ${formatCurrency(efTarget)}`} progress={efPct} />
          <Card title="Renewals upcoming" value={`${upcoming.length}`} subtitle={upcoming[0]? `${upcoming[0].name || upcoming[0].insurer || upcoming[0].policyType} • ${upcoming[0].renewal}` : '—'} />
        </div>
      </Section>

      <Section title="Net worth trend">
        {netSeries.length ? (
          <div className="rounded-md border p-3">
            <LineChart data={netSeries} height={80} />
            <div className="mt-2 text-xs text-gray-500">{netLabels.join(' • ')}</div>
            <div className="mt-3 flex gap-2">
              <button className="rounded-md border px-3 py-2" onClick={snapshotNow}>Create snapshot</button>
              <button className="rounded-md border px-3 py-2" onClick={exportNetCsv}>Export CSV</button>
            </div>
          </div>
        ) : (
          <div className="text-sm text-gray-500">No snapshots yet. Add assets/liabilities below and click Create snapshot.</div>
        )}
      </Section>

      <Section title="Assets">
        <AssetForm onAdd={addAsset} />
        <List tableHeaders={["Name","Type","Value","Note"]} rows={assets.items.map(a => [a.name, a.type, formatCurrency(parseFloat(a.value||'0')||0), a.note||''])} onRemoveIds={assets.remove} ids={assets.items.map(a=>a.id)} />
        <div className="mt-2 text-sm text-gray-600">Manual assets total: <span className="tabular-nums">{formatCurrency(manualAssetsTotal)}</span></div>

        <div className="mt-5 rounded-md border p-3 bg-white">
          <div className="font-medium">Linked investments</div>
          <SimpleTable headers={["Class","Instrument","Value","Return %"]} rows={investments.items.map(it => [it.class || '—', it.instrument || '—', formatCurrency(parseFloat(it.value || it.amount || '0')||0), (it.returnPct ? `${it.returnPct}%` : '—')])} />
          <div className="mt-1 text-sm text-gray-600">Linked investments total: <span className="tabular-nums">{formatCurrency(linkedInvestmentTotal)}</span></div>
        </div>

        <div className="mt-3 text-sm font-medium">Assets total (manual + linked): <span className="tabular-nums">{formatCurrency(totalAssets)}</span></div>
      </Section>

      <Section title="Liabilities">
        <LiabilityForm onAdd={addLiability} />
        <List tableHeaders={["Name","Type","Outstanding","EMI","Due","Note"]} rows={liabilities.items.map(l => [
          l.name,
          l.type,
          <span className="text-red-600 tabular-nums">{formatCurrency(parseFloat(l.outstanding||'0')||0)}</span>,
          l.emi ? <span className="text-red-600 tabular-nums">{formatCurrency(parseFloat(l.emi||'0')||0)}</span> : '',
          l.due || '',
          l.note || ''
        ])} onRemoveIds={liabilities.remove} ids={liabilities.items.map(l=>l.id)} />
        <div className="mt-2 text-sm text-gray-600">Manual liabilities total: <span className="text-red-700 tabular-nums">{formatCurrency(manualLiabsTotal)}</span></div>

        <div className="mt-5 rounded-md border p-3 bg-white">
          <div className="font-medium">Linked loans (from Loan EMI)</div>
          <SimpleTable headers={["Name","Type","Outstanding","EMI","Next due"]} rows={loans.items.map(l => [
            l.name||'—',
            l.type||'Loan',
            <span className="text-red-600 tabular-nums">{formatCurrency(computeOutstanding(l))}</span>,
            <span className="text-red-600 tabular-nums">{formatCurrency(parseFloat(l.emi||'0')||0)}</span>,
            nextDueDate(l)
          ])} />
          <div className="mt-1 text-sm text-gray-600">Linked loans outstanding total: <span className="text-red-700 tabular-nums">{formatCurrency(loanOutstandingTotal)}</span></div>
        </div>

        <div className="mt-3 text-sm font-medium">Liabilities total (manual + linked): <span className="text-red-700 tabular-nums">{formatCurrency(totalLiabs)}</span></div>
      </Section>

      <Section title="Emergency Fund">
        <div className="rounded-md border p-3">
          <div className="flex items-center justify-between text-sm">
            <span>Coverage</span>
            <span className="tabular-nums">{efCoverageMonths.toFixed(1)} / {efTargetMonths} mo</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-gray-200"><div className="h-2 rounded-full bg-black" style={{ width: `${efPct}%` }} /></div>
          <div className="mt-1 text-xs text-gray-600">Gap: {formatCurrency(efGap)}</div>
        </div>
      </Section>

      <Section title="Policies (Health / Term / Other)">
        <PolicyForm onAdd={addPolicy} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-md border p-3">
            <div className="text-sm text-gray-600">Health coverage</div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span>Have</span><span className="tabular-nums">{formatCurrency(healthCoverage)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span>Suggested</span>
              <span className="tabular-nums">{formatCurrency(healthSuggested as number)}</span>
            </div>
            <div className="mt-2 text-xs text-gray-600 flex items-center gap-2">
              <span>Adjust suggestion:</span>
              <input type="number" className="w-28 rounded-md border px-2 py-1" value={healthSuggested as number} onChange={(e)=> setHealthSuggested(parseFloat(e.target.value)||0)} />
            </div>
            <div className="mt-1 text-xs text-gray-600">Gap: {formatCurrency(healthGap)}</div>
          </div>
          <div className="rounded-md border p-3">
            <div className="text-sm text-gray-600">Term coverage</div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span>Have</span><span className="tabular-nums">{formatCurrency(termCoverage)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span>Suggested</span>
              <span className="tabular-nums">{formatCurrency(termSuggested)}</span>
            </div>
            <div className="mt-2 text-xs text-gray-600 flex items-center gap-2">
              <span>Factor (x annual income):</span>
              <input type="number" step={1} className="w-20 rounded-md border px-2 py-1" value={termFactor as number} onChange={(e)=> setTermFactor(parseFloat(e.target.value)||0)} />
            </div>
            <div className="mt-1 text-xs text-gray-600">Gap: {formatCurrency(termGap)}</div>
          </div>
        </div>

        <List tableHeaders={["Type","Name","Insurer","Coverage","Premium","Renewal","Note"]} rows={policies.items.map(p => [p.policyType, p.name, p.insurer||'', formatCurrency(parseFloat(p.coverage||'0')||0), formatCurrency(parseFloat(p.premium||'0')||0), p.renewal || '', p.note || ''])} onRemoveIds={policies.remove} ids={policies.items.map(p=>p.id)} />
      </Section>
    </div>
  );
}

function sum(values: (string|number|undefined)[]) {
  return values.reduce<number>((s,v)=> s + (typeof v==='number'? v : (parseFloat(String(v)||'0')||0)), 0);
}

function Card({ title, value, subtitle, progress }: { title: string; value: string; subtitle?: string; progress?: number }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-sm text-gray-600">{title}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      {subtitle ? <div className="mt-1 text-xs text-gray-600">{subtitle}</div> : null}
      {typeof progress==='number' ? (
        <div className="mt-2 h-2 w-full rounded-full bg-gray-200"><div className="h-2 rounded-full bg-black" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} /></div>
      ) : null}
    </div>
  );
}

function AssetForm({ onAdd }: { onAdd: (a: Asset) => void }) {
  const [f, s] = React.useState<Asset>({ name: '', type: 'Cash', value: '', note: '' });
  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
      <label className="block"><span className="text-sm text-gray-700">Name</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Type</span>
        <select className="mt-1 w-full rounded-md border px-3 py-2" value={f.type} onChange={(e)=> s({ ...f, type: e.target.value })}>
          <option>Cash</option>
          <option>Bank</option>
          <option>FD</option>
          <option>MF</option>
          <option>Stock</option>
          <option>Gold</option>
          <option>EPF/PPF</option>
          <option>Real Estate</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block"><span className="text-sm text-gray-700">Value (₹)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.value} onChange={(e)=> s({ ...f, value: e.target.value })} /></label>
      <label className="block md:col-span-2"><span className="text-sm text-gray-700">Note</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.note||''} onChange={(e)=> s({ ...f, note: e.target.value })} /></label>
      <div className="md:col-span-5"><button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={()=> { if (!f.name || !f.value) return; onAdd(f); s({ name: '', type: 'Cash', value: '', note: '' }); }}>Add</button></div>
    </div>
  );
}

function LiabilityForm({ onAdd }: { onAdd: (l: Liability) => void }) {
  const [f, s] = React.useState<Liability>({ name: '', type: 'Loan', outstanding: '', interest: '', emi: '', due: '', note: '' });
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
      <label className="block"><span className="text-sm text-gray-700">Name</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Type</span>
        <select className="mt-1 w-full rounded-md border px-3 py-2" value={f.type} onChange={(e)=> s({ ...f, type: e.target.value })}>
          <option>Loan</option>
          <option>Credit Card</option>
          <option>Mortgage</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block"><span className="text-sm text-gray-700">Outstanding (₹)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.outstanding} onChange={(e)=> s({ ...f, outstanding: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">EMI (₹)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.emi||''} onChange={(e)=> s({ ...f, emi: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Due</span><input type="date" className="mt-1 w-full rounded-md border px-3 py-2" value={f.due||''} onChange={(e)=> s({ ...f, due: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Note</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.note||''} onChange={(e)=> s({ ...f, note: e.target.value })} /></label>
      <div className="md:col-span-6"><button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={()=> { if (!f.name || !f.outstanding) return; onAdd(f); s({ name: '', type: 'Loan', outstanding: '', interest: '', emi: '', due: '', note: '' }); }}>Add</button></div>
    </div>
  );
}

function PolicyForm({ onAdd }: { onAdd: (p: Policy) => void }) {
  const [f, s] = React.useState<Policy>({ policyType: 'Health', insurer: '', name: '', coverage: '', premium: '', renewal: '', note: '' });
  return (
    <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
      <label className="block"><span className="text-sm text-gray-700">Type</span>
        <select className="mt-1 w-full rounded-md border px-3 py-2" value={f.policyType} onChange={(e)=> s({ ...f, policyType: e.target.value as any })}>
          <option>Health</option>
          <option>Term</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block"><span className="text-sm text-gray-700">Insurer</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.insurer||''} onChange={(e)=> s({ ...f, insurer: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Name</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Coverage (₹)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.coverage} onChange={(e)=> s({ ...f, coverage: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Premium (₹)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.premium} onChange={(e)=> s({ ...f, premium: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Renewal</span><input type="date" className="mt-1 w-full rounded-md border px-3 py-2" value={f.renewal} onChange={(e)=> s({ ...f, renewal: e.target.value })} /></label>
      <label className="block md:col-span-2"><span className="text-sm text-gray-700">Note</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.note||''} onChange={(e)=> s({ ...f, note: e.target.value })} /></label>
      <div className="md:col-span-7"><button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={()=> { if (!f.name || !f.coverage) return; onAdd(f); s({ policyType: 'Health', insurer: '', name: '', coverage: '', premium: '', renewal: '', note: '' }); }}>Add</button></div>
    </div>
  );
}

function List({ tableHeaders, rows, onRemoveIds, ids }: { tableHeaders: string[]; rows: React.ReactNode[][]; onRemoveIds: (id: string)=>void; ids: string[] }) {
  return (
    <div className="overflow-x-auto mt-3">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            {tableHeaders.map(h => <th key={h} className="py-2 pr-4">{h}</th>)}
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r,i)=> (
            <tr key={i} className="border-t">
              {r.map((c,j)=> <td key={j} className="py-2 pr-4">{c}</td>)}
              <td className="py-2 text-right"><button className="text-red-600" onClick={()=> onRemoveIds(ids[i])}>Delete</button></td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={tableHeaders.length+1}>Nothing yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto mt-3">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            {headers.map((h) => (<th key={h} className="py-2 pr-4">{h}</th>))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              {r.map((c, j) => (<td key={j} className="py-2 pr-4">{c}</td>))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={headers.length}>Nothing yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function LineChart({ data, height=80 }: { data: number[]; height?: number }) {
  if (!data.length) return null;
  const w = Math.max(120, data.length * 16);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v,i)=> {
    const x = Math.round((i/(data.length-1)) * (w-2)) + 1;
    const y = Math.round(height - ((v - min)/range) * (height-2)) + 1;
    return `${x},${y}`;
  }).join(' ');
  return (
    <div className="overflow-x-auto">
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true">
<polyline fill="none" stroke="#4f46e5" strokeWidth="2" points={points} />
      </svg>
    </div>
  );
}

function nextDueDate(l: Loan) {
  try {
    const dueDay = Math.max(1, Math.min(28, parseInt(l.dueDay || '5')));
    const start = parseYYYYMM(l.startMonth || new Date().toISOString().slice(0,7));
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), dueDay);
    return toISODate(d);
  } catch { return ''; }
}

function computeOutstanding(l: Loan) {
  const P = parseFloat(l.principal || '0') || 0;
  const n = Math.max(1, parseInt(l.tenureMonths || '0') || 0);
  const rAnnual = Math.max(0, parseFloat(l.annualRatePct || '0') || 0) / 100;
  const i = rAnnual / 12;
  const start = parseYYYYMM(l.startMonth || new Date().toISOString().slice(0,7));
  const k = Math.max(0, Math.min(n, monthsBetween(start, new Date())));
  if (P <= 0) return 0;
  if (i === 0) {
    return Math.max(0, P * (1 - k / n));
  }
  const pow = Math.pow(1 + i, n);
  const powk = Math.pow(1 + i, k);
  const rem = P * (pow - powk) / (pow - 1);
  return Math.max(0, rem);
}

function monthsBetween(a: Date, b: Date) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() ? 1 : 0);
}

function parseYYYYMM(s: string) {
  const [y, m] = s.split('-').map((x) => parseInt(x));
  return new Date(y, (m || 1) - 1, 1);
}

function toISODate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function readPlan(): any | null {
  try {
    const raw = localStorage.getItem('youontrack:plan');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function downloadCsv(rows: (string|number)[][], filename: string) {
  const csv = rows.map(r => r.map(field => `"${String(field ?? '').replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
