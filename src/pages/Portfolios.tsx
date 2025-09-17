import React from 'react';
import { useLocalList } from '../lib/hooks';
import { formatCurrency } from '../lib/finance';
import { fetchPriceHistory, normalizeSeries } from '../lib/market';

// A simple portfolios module that lets you create named portfolios and add holdings
// Each portfolio computes value, day change (approx using last two closes), allocation, and a mini chart

export type Holding = {
  symbol: string;     // e.g., AAPL, RELIANCE.NS
  name: string;       // display name
  quantity: string;   // number string
  price: string;      // latest price per unit (you can paste from broker)
  cost: string;       // average buy cost per unit
};

export type Portfolio = {
  title: string;
  note?: string;
};

export default function Portfolios() {
  const folders = useLocalList<Portfolio>('port:list', []);
  const holdings = useLocalList<Holding & { pid: string }>('port:hold', []);

  const [selected, setSelected] = React.useState<string | null>(folders.items[0]?.id || null);
  React.useEffect(() => {
    if (!selected && folders.items[0]) setSelected(folders.items[0].id);
  }, [folders.items, selected]);

  const current = holdings.items.filter((h) => h.pid === selected);

  const prices = usePriceCache(current.map((h) => h.symbol));

  const rows = current.map((h) => {
    const qty = parseFloat(h.quantity) || 0;
    const price = parseFloat(h.price) || prices[h.symbol]?.last || 0;
    const cost = parseFloat(h.cost) || 0;
    const value = qty * price;
    const invested = qty * cost;
    const pnl = value - invested;
    const dayPct = prices[h.symbol]?.dayPct ?? 0;
    return { h, qty, price, cost, value, invested, pnl, dayPct };
  });

  const totalValue = rows.reduce((s, r) => s + r.value, 0);
  const totalInvested = rows.reduce((s, r) => s + r.invested, 0);
  const totalPnL = totalValue - totalInvested;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Portfolios</h1>
        <div className="text-sm text-gray-600">Total value: <span className="tabular-nums font-medium">{formatCurrency(totalValue)}</span></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0">
        <section className="rounded-lg border p-4 lg:col-span-1 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Folders</h2>
            <AddPortfolio onAdd={(p)=> folders.add(p)} />
          </div>
          <ul className="mt-3 space-y-2">
            {folders.items.map((p) => (
              <li key={p.id}>
                <button
                  className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${selected===p.id ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30' : 'hover:bg-indigo-50/40 dark:hover:bg-indigo-900/20'}`}
                  onClick={()=> setSelected(p.id)}
                >
                  <div className="font-medium">{p.title}</div>
                  {p.note ? <div className="text-xs text-gray-500">{p.note}</div> : null}
                </button>
              </li>
            ))}
            {folders.items.length === 0 && <li className="text-sm text-gray-500">Create your first portfolio</li>}
          </ul>
        </section>

        <section className="rounded-lg border p-4 lg:col-span-2 min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <h2 className="font-medium">Holdings</h2>
            {selected ? <AddHolding onAdd={(h)=> holdings.add({ ...h, pid: selected })} /> : <div className="text-sm text-gray-500">Select a folder</div>}
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">Symbol</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Qty</th>
                  <th className="py-2 pr-4">Price</th>
                  <th className="py-2 pr-4">Cost</th>
                  <th className="py-2 pr-4">Value</th>
                  <th className="py-2 pr-4">P/L</th>
                  <th className="py-2 pr-4">Day</th>
                  <th className="py-2 pr-4">Trend</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.h.id} className="border-t align-top">
                    <td className="py-2 pr-4 tabular-nums">{r.h.symbol}</td>
                    <td className="py-2 pr-4">{r.h.name}</td>
                    <td className="py-2 pr-4 tabular-nums">{r.qty}</td>
                    <td className="py-2 pr-4 tabular-nums">{formatCurrency(r.price)}</td>
                    <td className="py-2 pr-4 tabular-nums">{formatCurrency(r.cost)}</td>
                    <td className="py-2 pr-4 tabular-nums">{formatCurrency(r.value)}</td>
                    <td className={`py-2 pr-4 tabular-nums ${r.pnl>=0?'text-green-600':'text-red-600'}`}>{formatCurrency(r.pnl)}</td>
                    <td className={`py-2 pr-4 tabular-nums ${r.dayPct>=0?'text-green-600':'text-red-600'}`}>{r.dayPct>=0?'+':''}{(r.dayPct*100).toFixed(2)}%</td>
                    <td className="py-2 pr-4"><Sparkline data={prices[r.h.symbol]?.norm || []} /></td>
                    <td className="py-2 text-right"><button className="rounded-md border px-2 py-1 text-xs text-red-600" onClick={()=> holdings.remove(r.h.id)}>Delete</button></td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={10}>No holdings yet</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {rows.length > 0 && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <KPI label="Invested" value={formatCurrency(totalInvested)} />
              <KPI label="Value" value={formatCurrency(totalValue)} />
              <KPI label="Total P/L" value={<span className={totalPnL>=0?'text-green-600':'text-red-600'}>{formatCurrency(totalPnL)}</span>} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function KPI({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-xs text-gray-600">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

function AddPortfolio({ onAdd }: { onAdd: (p: Portfolio) => void }) {
  const [f, s] = React.useState<Portfolio>({ title: '', note: '' });
  return (
    <div className="flex items-center gap-2 text-sm">
      <input className="w-40 rounded-md border px-3 py-2" placeholder="Title" value={f.title} onChange={(e)=> s({ ...f, title: e.target.value })} />
      <input className="w-48 rounded-md border px-3 py-2" placeholder="Note" value={f.note||''} onChange={(e)=> s({ ...f, note: e.target.value })} />
      <button className="rounded-md border px-3 py-2" onClick={()=> { if (!f.title) return; onAdd(f); s({ title: '', note: '' }); }}>Add</button>
    </div>
  );
}

function AddHolding({ onAdd }: { onAdd: (h: Holding) => void }) {
  const [h, s] = React.useState<Holding>({ symbol: '', name: '', quantity: '', price: '', cost: '' });
  return (
    <div className="flex flex-wrap items-end gap-2 text-sm">
      <label className="block">
        <div className="text-xs text-gray-600">Symbol</div>
        <input className="mt-1 w-28 rounded-md border px-2 py-1" value={h.symbol} onChange={(e)=> s({ ...h, symbol: e.target.value })} placeholder="AAPL" />
      </label>
      <label className="block">
        <div className="text-xs text-gray-600">Name</div>
        <input className="mt-1 w-44 rounded-md border px-2 py-1" value={h.name} onChange={(e)=> s({ ...h, name: e.target.value })} placeholder="Apple Inc" />
      </label>
      <label className="block">
        <div className="text-xs text-gray-600">Qty</div>
        <input className="mt-1 w-24 rounded-md border px-2 py-1" value={h.quantity} onChange={(e)=> s({ ...h, quantity: e.target.value })} placeholder="0" />
      </label>
      <label className="block">
        <div className="text-xs text-gray-600">Price</div>
        <input className="mt-1 w-28 rounded-md border px-2 py-1" value={h.price} onChange={(e)=> s({ ...h, price: e.target.value })} placeholder="0" />
      </label>
      <label className="block">
        <div className="text-xs text-gray-600">Cost</div>
        <input className="mt-1 w-28 rounded-md border px-2 py-1" value={h.cost} onChange={(e)=> s({ ...h, cost: e.target.value })} placeholder="0" />
      </label>
      <button className="rounded-md bg-black px-3 py-1.5 text-white" onClick={()=> { if (!h.symbol || !h.quantity) return; onAdd(h); s({ symbol: '', name: '', quantity: '', price: '', cost: '' }); }}>Add holding</button>
    </div>
  );
}

function usePriceCache(symbols: string[]) {
  const [data, setData] = React.useState<Record<string, { norm: number[]; last: number; dayPct: number }>>({});
  React.useEffect(() => {
    let alive = true;
    (async () => {
      const out: Record<string, { norm: number[]; last: number; dayPct: number }> = {};
      for (const s of Array.from(new Set(symbols)).filter(Boolean)) {
        try {
          const series = await fetchPriceHistory(s);
          const norm = normalizeSeries(series);
          const last = series[series.length-1];
          const prev = series[Math.max(0, series.length-2)] || last;
          const dayPct = prev ? (last - prev) / prev : 0;
          out[s] = { norm, last, dayPct };
        } catch {
          out[s] = { norm: [], last: 0, dayPct: 0 };
        }
      }
      if (alive) setData(out);
    })();
    return () => { alive = false; };
  }, [symbols.join('|')]);
  return data;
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

