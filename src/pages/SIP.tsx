import React from 'react';
import { computeSipMonthly } from '../lib/sip';
import { formatCurrency, formatINRShort } from '../lib/finance';
import { useLocalList } from '../lib/hooks';
import { fetchPriceHistory, normalizeSeries } from '../lib/market';

function useLocalState<T>(key: string, initial: T) {
  const [state, setState] = React.useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  React.useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState] as const;
}

function NumberField({ label, value, onChange, suffix, hint }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  suffix?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm text-gray-700">{label}</span>
      <div className="mt-1 flex items-center rounded-md border px-3 py-2">
        <input
          type="number"
          inputMode="decimal"
          className="w-full outline-none"
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        />
        {suffix ? <span className="ml-2 text-gray-500 text-sm">{suffix}</span> : null}
      </div>
      {hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
    </label>
  );
}

export default function SIP() {
  const [targetCorpus, setTargetCorpus] = useLocalState<number>('sip:target', 1000000);
  const [years, setYears] = useLocalState<number>('sip:years', 10);
  const [expectedAnnualReturnPct, setReturn] = useLocalState<number>('sip:return', 12);
  const [inflationPct, setInflation] = useLocalState<number>('sip:inflation', 5);
  const [adjustForInflation, setAdjust] = useLocalState<boolean>('sip:adjust', true);
  const [annuityDue, setAnnuityDue] = useLocalState<boolean>('sip:due', false);

  const result = computeSipMonthly({
    targetCorpus,
    years,
    expectedAnnualReturnPct,
    adjustForInflation,
    inflationPct,
    annuityDue,
  });

  // Track actual SIPs (MF, Stock, Other)
  const sips = useLocalList<{ type: 'MF' | 'Stock' | 'Other'; name: string; symbol: string; monthly: string }>('sip:list', []);
  const totalMonthly = sips.items.reduce((s, it) => s + (parseFloat(it.monthly) || 0), 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">SIP Planner</h1>
        <p className="mt-2 text-gray-600">Compute the monthly SIP to reach your target corpus, and track your MF/Stock/Other SIPs.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <NumberField label="Target corpus" value={targetCorpus} onChange={setTargetCorpus} suffix="₹" hint={`${formatCurrency(targetCorpus)} (${formatINRShort(targetCorpus)})`} />
          <NumberField label="Years" value={years} onChange={setYears} />
          <NumberField label="Expected return (annual %)" value={expectedAnnualReturnPct} onChange={setReturn} suffix="%" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={adjustForInflation} onChange={(e) => setAdjust(e.target.checked)} />
            Adjust for inflation
          </label>
          {adjustForInflation ? (
            <NumberField label="Inflation (annual %)" value={inflationPct} onChange={setInflation} suffix="%" />
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={annuityDue} onChange={(e) => setAnnuityDue(e.target.checked)} />
            Contribute at beginning of month
          </label>
        </div>

        <div className="space-y-4">
          <section className="rounded-lg border p-4">
            <h2 className="font-medium">Result</h2>
            <div className="mt-3 space-y-2 text-sm">
              <Row label="Monthly SIP" value={formatCurrency(result.monthly)} />
              <Row label="Total invested" value={formatCurrency(result.totalInvested)} />
              <Row label="Expected gains" value={formatCurrency(result.expectedGains)} />
            </div>
          </section>
        </div>
      </div>

      <section className="rounded-lg border p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">My SIPs (MF / Stock / Other)</h2>
          <div className="text-sm text-gray-700">Total monthly: <span className="tabular-nums font-medium">{formatCurrency(totalMonthly)}</span></div>
        </div>
        <SipForm onAdd={sips.add} />
        <SipList items={sips.items} onRemove={sips.remove} />
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function SipForm({ onAdd }: { onAdd: (item: { type: 'MF'|'Stock'|'Other'; name: string; symbol: string; monthly: string }) => void }) {
  const [f, s] = React.useState<{ type: 'MF'|'Stock'|'Other'; name: string; symbol: string; monthly: string }>({ type: 'MF', name: '', symbol: '', monthly: '' });
  return (
    <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-2">
      <label className="block">
        <span className="text-sm text-gray-700">Type</span>
        <select className="mt-1 w-full rounded-md border px-3 py-2" value={f.type} onChange={(e)=> s({ ...f, type: e.target.value as any })}>
          <option>MF</option>
          <option>Stock</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block">
        <span className="text-sm text-gray-700">Name</span>
        <input className="mt-1 w-full rounded-md border px-3 py-2" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} placeholder="e.g., Nifty 50 Index Fund" />
      </label>
      <label className="block">
        <span className="text-sm text-gray-700">Symbol</span>
        <input className="mt-1 w-full rounded-md border px-3 py-2" value={f.symbol} onChange={(e)=> s({ ...f, symbol: e.target.value })} placeholder="e.g., ^NSEI, RELIANCE.NS" />
      </label>
      <label className="block">
        <span className="text-sm text-gray-700">Monthly (₹)</span>
        <input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.monthly} onChange={(e)=> s({ ...f, monthly: e.target.value })} />
      </label>
      <div className="flex items-end">
        <button className="w-full rounded-md bg-black px-3 py-2 text-white" onClick={()=> { if (!f.name || !f.monthly) return; onAdd(f); s({ type: 'MF', name: '', symbol: '', monthly: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function SipList({ items, onRemove }: { items: { id: string, type: string, name: string, symbol: string, monthly: string }[]; onRemove: (id: string) => void }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-2 pr-4">Type</th>
            <th className="py-2 pr-4">Name</th>
            <th className="py-2 pr-4">Symbol</th>
            <th className="py-2 pr-4">Monthly</th>
            <th className="py-2 pr-4">Trend</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id} className="border-t align-top">
              <td className="py-2 pr-4">{it.type}</td>
              <td className="py-2 pr-4">{it.name}</td>
              <td className="py-2 pr-4">{it.symbol || '—'}</td>
              <td className="py-2 pr-4 tabular-nums">{formatCurrency(parseFloat(it.monthly)||0)}</td>
              <td className="py-2 pr-4"><Trend symbol={it.symbol} /></td>
              <td className="py-2 text-right"><button className="text-red-600" onClick={()=> onRemove(it.id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Trend({ symbol }: { symbol: string }) {
  const [series, setSeries] = React.useState<number[] | null>(null);
  React.useEffect(() => {
    let mounted = true;
    if (!symbol) { setSeries(null); return; }
    fetchPriceHistory(symbol).then((s)=> { if (mounted) setSeries(s); }).catch(()=> { if (mounted) setSeries(null); });
    return () => { mounted = false; };
  }, [symbol]);
  if (!symbol) return <span className="text-gray-400">—</span>;
  if (!series) return <span className="text-gray-400">…</span>;
  const norm = normalizeSeries(series);
  return <Sparkline data={norm} />;
}

function Sparkline({ data, width = 120, height = 28 }: { data: number[]; width?: number; height?: number }) {
  if (!data || data.length < 2) return <div className="text-gray-400">—</div>;
  const step = width / (data.length - 1);
  const d = data.map((v, i) => {
    const x = Math.round(i * step);
    const y = Math.round(height - v * height);
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
<path d={d} fill="none" stroke="#4f46e5" strokeWidth="2" />
    </svg>
  );
}

