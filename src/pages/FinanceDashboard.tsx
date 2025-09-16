import React from 'react';
import { Link } from 'react-router-dom';
import { useLocalList } from '../lib/hooks';
import { formatCurrency } from '../lib/finance';
import { fetchPriceHistory, normalizeSeries } from '../lib/market';

// Local watchlist items that complement symbols from SIPs
// { name, symbol }

type Watch = { name: string; symbol: string };

type PriceInfo = { series: number[]; norm: number[]; changePct: number };

function usePrices(symbols: string[]) {
  const [data, setData] = React.useState<Record<string, PriceInfo>>({});
  React.useEffect(() => {
    let alive = true;
    (async () => {
      const entries: [string, PriceInfo][] = [];
      for (const s of Array.from(new Set(symbols)).filter(Boolean)) {
        try {
          const series = await fetchPriceHistory(s);
          const norm = normalizeSeries(series);
          const last = series[series.length - 1];
          const prev = series[Math.max(0, series.length - 2)];
          const changePct = prev ? ((last - prev) / prev) : 0;
          entries.push([s, { series, norm, changePct }]);
        } catch {
          // ignored; fetchPriceHistory already falls back
        }
      }
      if (!alive) return;
      const obj: Record<string, PriceInfo> = {};
      for (const [k, v] of entries) obj[k] = v;
      setData(obj);
    })();
    return () => { alive = false; };
  }, [symbols.join('|')]);
  return data;
}

export default function FinanceDashboard() {
  const invest = useLocalList<{ class: string; instrument: string; amount: string; value: string }>('fin:invest', []);
  const sips = useLocalList<{ type: string; name: string; symbol: string; monthly: string }>('sip:list', []);
  const watch = useLocalList<Watch>('watch:list', []);

  const symbols = React.useMemo(() => {
    const set = new Set<string>();
    for (const it of sips.items) if (it.symbol) set.add(it.symbol);
    for (const it of watch.items) if (it.symbol) set.add(it.symbol);
    return Array.from(set);
  }, [sips.items, watch.items]);

  const prices = usePrices(symbols);

  // Portfolio summary from investments
  const totalInvest = invest.items.reduce((s,it)=> s + (parseFloat(it.value||it.amount||'0')||0), 0);
  const byClass: Record<string, number> = {};
  for (const it of invest.items) byClass[it.class||'Other'] = (byClass[it.class||'Other']||0) + (parseFloat(it.value||it.amount||'0')||0);
  const topClasses = Object.entries(byClass).sort((a,b)=>b[1]-a[1]).slice(0,4);

  const movers = React.useMemo(() => {
    const rows: { name: string; symbol: string; change: number }[] = [];
    for (const it of sips.items) {
      const p = prices[it.symbol];
      if (!p) continue; rows.push({ name: it.name, symbol: it.symbol, change: p.changePct });
    }
    for (const it of watch.items) {
      const p = prices[it.symbol];
      if (!p) continue; rows.push({ name: it.name, symbol: it.symbol, change: p.changePct });
    }
    return rows.sort((a,b)=> Math.abs(b.change) - Math.abs(a.change)).slice(0,8);
  }, [sips.items, watch.items, prices]);

  const [q, setQ] = React.useState('');
  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    window.open(`https://www.google.com/finance?q=${encodeURIComponent(q.trim())}`, '_blank');
  }

  const indices = [
    { label: 'NIFTY 50', symbol: '^NSEI' },
    { label: 'SENSEX', symbol: '^BSESN' },
    { label: 'Nifty Bank', symbol: '^NSEBANK' },
    { label: 'Nifty IT', symbol: '^CNXIT' },
  ];
  const indexPrices = usePrices(indices.map(i => i.symbol));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Finance</h1>
        <Link to="/finance/records" className="text-sm text-gray-600 hover:text-gray-900">Records</Link>
      </div>

      {/* Search */}
      <form onSubmit={onSearch} className="relative">
        <input
          className="w-full rounded-full border px-5 py-3 text-sm shadow-sm"
          placeholder="Search for stocks, ETFs & more"
          value={q}
          onChange={(e)=> setQ(e.target.value)}
        />
      </form>

      {/* Indices row */}
      <div className="nav-scroll flex gap-3 overflow-x-auto py-1">
        {indices.map((idx) => {
          const p = indexPrices[idx.symbol];
          const pct = p ? Math.round(p.changePct * 10000)/100 : 0;
          const up = pct >= 0;
          return (
            <div key={idx.symbol} className="min-w-[200px] rounded-lg border px-3 py-2">
              <div className="text-sm text-gray-600">{idx.label}</div>
              <div className={`text-xs ${up? 'text-green-700':'text-red-700'}`}>{up? '▲' : '▼'} {pct}%</div>
              <div className="mt-1"><Sparkline data={p?.norm || []} width={180} height={28} /></div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Left two columns: movers and watchlist */}
        <div className="md:col-span-2 space-y-5">
          <section className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Top movers in your lists</h2>
              <AddWatch onAdd={(w)=> watch.add(w)} />
            </div>
            <div className="mt-3">
              {movers.length ? (
                <ul className="divide-y">
                  {movers.map((m)=> {
                    const p = prices[m.symbol];
                    const pct = Math.round((m.change||0) * 10000)/100; // to %
                    const up = pct >= 0;
                    return (
                      <li key={m.symbol} className="flex items-center justify-between gap-3 py-2">
                        <div className="w-12 shrink-0 rounded bg-gray-100 text-center text-xs text-gray-500 px-2 py-1">{m.symbol || '—'}</div>
                        <div className="flex-1 truncate">{m.name}</div>
                        <div className="w-40"><Sparkline data={p?.norm || []} /></div>
                        <div className={`w-20 text-right tabular-nums ${up? 'text-green-700' : 'text-red-700'}`}>{up? '+' : ''}{pct}%</div>
                      </li>
                    );
                  })}
                </ul>
              ) : <div className="text-sm text-gray-500">Add symbols to your watchlist to see movers.</div>}
            </div>
          </section>

          <section className="rounded-lg border p-4">
            <h2 className="font-medium">Watchlist</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-2 pr-4">Symbol</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Trend</th>
                    <th className="py-2 pr-4">Change</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {watch.items.map((w)=> {
                    const p = prices[w.symbol];
                    const pct = p ? Math.round(p.changePct * 10000)/100 : 0;
                    const up = pct >= 0;
                    return (
                      <tr key={w.id} className="border-t align-middle">
                        <td className="py-2 pr-4 tabular-nums">{w.symbol}</td>
                        <td className="py-2 pr-4">{w.name}</td>
                        <td className="py-2 pr-4"><Sparkline data={p?.norm || []} /></td>
                        <td className={`py-2 pr-4 ${up? 'text-green-700' : 'text-red-700'}`}>{up? '+' : ''}{pct}%</td>
                        <td className="py-2 text-right"><button className="text-red-600" onClick={()=> watch.remove(w.id)}>Delete</button></td>
                      </tr>
                    );
                  })}
                  {watch.items.length === 0 && (
                    <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={5}>Nothing yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right column: portfolio */}
        <div className="space-y-5">
          <section className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Your portfolios</h2>
              <Link to="/portfolios" className="text-sm text-gray-600 hover:text-gray-900">View</Link>
            </div>
            <div className="mt-3 text-2xl font-semibold tabular-nums">{formatCurrency(totalInvest)}</div>
            <div className="mt-2 text-sm text-gray-500">From Investments list</div>
            <div className="mt-3 space-y-2 text-sm">
              {topClasses.length ? topClasses.map(([cls, val]) => (
                <div key={cls} className="flex items-center justify-between">
                  <span>{cls}</span>
                  <span className="tabular-nums">{formatCurrency(val)}</span>
                </div>
              )) : <div className="text-gray-500">Add investments to see breakdown</div>}
            </div>
          </section>

          <section className="rounded-lg border p-4">
            <h2 className="font-medium">Market trends</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <TrendPill label="Gainers" color="green" count={movers.filter(m=>m.change>0).length} />
              <TrendPill label="Losers" color="red" count={movers.filter(m=>m.change<0).length} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function TrendPill({ label, color, count }: { label: string; color: 'green'|'red'; count: number }) {
  const cls = color === 'green' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700';
  return (
    <div className={`rounded-md border px-3 py-2 text-center ${cls}`}>{label}: {count}</div>
  );
}

function AddWatch({ onAdd }: { onAdd: (w: Watch) => void }) {
  const [f, s] = React.useState<Watch>({ name: '', symbol: '' });
  return (
    <div className="flex items-center gap-2 text-sm">
      <input className="w-40 rounded-md border px-2 py-1" placeholder="Name" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} />
      <input className="w-28 rounded-md border px-2 py-1" placeholder="Symbol" value={f.symbol} onChange={(e)=> s({ ...f, symbol: e.target.value })} />
      <button className="rounded-md border px-3 py-1.5" onClick={()=> { if (!f.symbol) return; onAdd(f); s({ name: '', symbol: '' }); }}>Add</button>
    </div>
  );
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

