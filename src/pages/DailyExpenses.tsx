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

type Expense = { date: string; amount: string; category: string; account?: string; description?: string; note?: string; mode?: string; repeat?: string; notes?: string };
type Budget = { month: string; category: string; planned: string };
type Goal = { type: string; name: string; target: string; targetDate: string; saved: string };

export default function DailyExpenses() {
  const expenses = useLocalList<Expense>('fin:expense', []);
  const budgets = useLocalList<Budget>('fin:budget', []);
  const goals = useLocalList<Goal>('purch:goals', []);

  const [categories, setCategories] = useLocalState<string[]>('fin:categories', []);
  React.useEffect(() => {
    if (!categories || categories.length === 0) {
      const uniq = Array.from(new Set((expenses.items || []).map(e => e.category).filter(Boolean))) as string[];
      if (uniq.length) setCategories(uniq);
    }
  }, []);

  const [type, setType] = React.useState<'Expense'|'Goal Contribution'>('Expense');
  const [form, setForm] = React.useState<Expense>({ date: nowLocalDateTime(), amount: '', category: '', account: 'Cash', description: '', note: '' });
  const [goalId, setGoalId] = React.useState<string>('');
  const [showNewCat, setShowNewCat] = React.useState(false);
  const [newCat, setNewCat] = React.useState('');
  const amountRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    // Autofocus amount on mount/type change
    amountRef.current?.focus();
  }, [type]);

  const canSave = React.useMemo(() => {
    const amt = parseFloat(form.amount || '0');
    if (!(amt > 0)) return false;
    if (type === 'Goal Contribution' && !goalId) return false;
    return true;
  }, [form.amount, type, goalId]);

  function addCategory() {
    const name = newCat.trim();
    if (!name) return;
    if (!categories.includes(name)) setCategories([name, ...categories]);
    setForm({ ...form, category: name });
    setNewCat('');
    setShowNewCat(false);
  }

  function save() {
    const amt = parseFloat(form.amount || '0');
    if (!amt || amt <= 0) return;

    if (type === 'Expense') {
      const rec: Expense = {
        date: form.date,
        amount: form.amount,
        category: form.category || 'General',
        account: form.account || 'Cash',
        description: form.description || '',
        note: form.note || '',
        mode: form.account || form.mode || '',
        repeat: 'none',
      };
      expenses.add(rec);
      if (rec.category && !categories.includes(rec.category)) setCategories([rec.category, ...categories]);
      setForm({ date: nowLocalDateTime(), amount: '', category: rec.category, account: rec.account, description: '', note: '' });
      return;
    }

    // Goal Contribution
    if (!goalId) return;
    const goal = goals.items.find(g => g.id === goalId);
    if (!goal) return;
    const newSaved = (parseFloat(goal.saved || '0') || 0) + amt;
    goals.update(goalId, { saved: String(newSaved) });
    setForm({ date: nowLocalDateTime(), amount: '', category: '', account: 'Cash', description: '', note: '' });
  }

  const [monthKey, setMonthKey] = React.useState(new Date().toISOString().slice(0,7));
  function shiftMonth(delta: number) {
    const [y,m] = monthKey.split('-').map(n=>parseInt(n));
    const d = new Date(y, m-1+delta, 1);
    setMonthKey(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }

  const budgetByCat = Object.fromEntries((budgets.items || []).filter(b => b.month === monthKey).map(b => [b.category || 'General', parseFloat(b.planned||'0')||0]));
  const actualByCat: Record<string, number> = {};
  const byDate: Record<string, Expense[]> = {};
  for (const e of expenses.items) {
    const dtMonth = (e.date || '').slice(0,7);
    if (dtMonth !== monthKey) continue;
    const cat = e.category || 'General';
    const amt = parseFloat(e.amount || '0') || 0;
    actualByCat[cat] = (actualByCat[cat] || 0) + amt;
    const dkey = (e.date || '').slice(0,10);
    (byDate[dkey] ||= []).push(e);
  }

  const cats = Array.from(new Set([...Object.keys(budgetByCat), ...Object.keys(actualByCat), ...categories])).sort();

  // Calendar
  const [selectedDate, setSelectedDate] = React.useState<string>('');
  React.useEffect(() => {
    setSelectedDate('');
  }, [monthKey]);
  const days = buildMonthDays(monthKey);
  const totalMonth = Object.values(actualByCat).reduce((a,b)=>a+b,0);

  // Stats
  const catDist = cats.map(cat => ({ cat, val: actualByCat[cat] || 0 })).filter(x=>x.val>0).sort((a,b)=>b.val-a.val).slice(0,6);
  const accountTotals = { Cash: 0, Card: 0 } as Record<string, number>;
  for (const e of expenses.items) {
    if ((e.date||'').slice(0,7)!==monthKey) continue;
    accountTotals[(e.account || e.mode || 'Cash')] = (accountTotals[(e.account || e.mode || 'Cash')]||0) + (parseFloat(e.amount||'0')||0);
  }
  const daysInMonth = days.length;
  const avgPerDay = daysInMonth ? totalMonth / daysInMonth : 0;
  const topCat = catDist[0]?.cat || '—';

  const todayIso = new Date().toISOString().slice(0,10);
  const todays = expenses.items.filter(e => (e.date||'').slice(0,10) === todayIso);

  function exportCsv() {
    const rows = [['date','amount','category','account','description','note']];
    for (const e of expenses.items) {
      if ((e.date||'').slice(0,7)!==monthKey) continue;
      rows.push([e.date||'', e.amount||'', e.category||'', (e.account||e.mode||''), e.description||'', e.note||e.notes||'']);
    }
    const csv = rows.map(r => r.map(field => `"${(field||'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `expenses-${monthKey}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  function exportPrint() {
    const win = window.open('', '_blank');
    if (!win) return;
    const rows = expenses.items.filter(e => (e.date||'').slice(0,7)===monthKey)
      .map(e => `<tr><td>${e.date||''}</td><td>${e.category||''}</td><td>${e.account||e.mode||''}</td><td style="text-align:right;">${formatCurrency(parseFloat(e.amount||'0')||0)}</td><td>${e.description||''}</td><td>${e.note||e.notes||''}</td></tr>`).join('');
    win.document.write(`<!doctype html><html><head><title>Expenses ${monthKey}</title><style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial} table{width:100%;border-collapse:collapse} th,td{padding:6px;border-top:1px solid #ddd} th{text-align:left;color:#666;font-weight:600}</style></head><body><h2>Expenses ${monthKey}</h2><table><thead><tr><th>Date</th><th>Category</th><th>Account</th><th>Amount</th><th>Description</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`);
    win.document.close();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Daily Expenses</h1>

      <Section title="Quick Add">
        <div className="rounded-lg border p-3 md:p-4 bg-white" onKeyDown={(e)=> { if (e.key==='Enter' && canSave) { e.preventDefault(); save(); } }}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border p-1">
              <button className={`px-3 py-1 rounded ${type==='Expense' ? 'bg-black text-white' : ''}`} onClick={()=> setType('Expense')}>Expense</button>
              <button className={`px-3 py-1 rounded ${type==='Goal Contribution' ? 'bg-black text-white' : ''}`} onClick={()=> setType('Goal Contribution')}>Goal</button>
            </div>
            <label className="text-sm text-gray-700 flex items-center gap-2">
              <span>Date</span>
              <input type="datetime-local" className="rounded-md border px-2 py-1" value={form.date} onChange={(e)=> setForm({ ...form, date: e.target.value })} />
            </label>
            {type==='Expense' && (
              <div className="inline-flex rounded-md border p-1">
                <button className={`px-3 py-1 rounded ${form.account==='Cash' ? 'bg-gray-900 text-white' : ''}`} onClick={()=> setForm({ ...form, account: 'Cash' })}>Cash</button>
                <button className={`px-3 py-1 rounded ${form.account==='Card' ? 'bg-gray-900 text-white' : ''}`} onClick={()=> setForm({ ...form, account: 'Card' })}>Card</button>
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-2">
            <label className="block md:col-span-3">
              <span className="text-sm text-gray-700">Amount (₹)</span>
              <input ref={amountRef} placeholder="0" inputMode="decimal" type="number" className="mt-1 w-full rounded-md border px-3 py-2 text-2xl font-semibold tabular-nums" value={form.amount} onChange={(e)=> setForm({ ...form, amount: e.target.value })} />
            </label>

            {type === 'Expense' ? (
              <div className="md:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-2">
                <label className="block">
                  <span className="text-sm text-gray-700">Category</span>
                  {!showNewCat ? (
                    <div className="mt-1 flex gap-2">
                      <select className="w-full rounded-md border px-3 py-2" value={form.category} onChange={(e)=> setForm({ ...form, category: e.target.value })}>
                        <option value="">Select</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <button className="rounded-md border px-2" onClick={()=> setShowNewCat(true)}>+ New</button>
                    </div>
                  ) : (
                    <div className="mt-1 flex gap-2">
                      <input className="w-full rounded-md border px-3 py-2" placeholder="New category" value={newCat} onChange={(e)=> setNewCat(e.target.value)} />
                      <button className="rounded-md bg-black px-3 py-2 text-white" onClick={addCategory}>Add</button>
                      <button className="rounded-md border px-3 py-2" onClick={()=> { setShowNewCat(false); setNewCat(''); }}>Cancel</button>
                    </div>
                  )}
                  {categories.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {categories.slice(0,8).map(c => (
                        <button key={c} className={`rounded-full border px-2 py-0.5 text-xs ${form.category===c ? 'bg-black text-white' : ''}`} onClick={()=> setForm({ ...form, category: c })}>{c}</button>
                      ))}
                    </div>
                  )}
                </label>
                <label className="block">
                  <span className="text-sm text-gray-700">Description</span>
                  <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="e.g., Groceries at Reliance" value={form.description||''} onChange={(e)=> setForm({ ...form, description: e.target.value })} />
                </label>
                <label className="block">
                  <span className="text-sm text-gray-700">Note</span>
                  <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="optional" value={form.note||''} onChange={(e)=> setForm({ ...form, note: e.target.value })} />
                </label>
              </div>
            ) : (
              <div className="md:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-sm text-gray-700">Goal</span>
                  <select className="mt-1 w-full rounded-md border px-3 py-2" value={goalId} onChange={(e)=> setGoalId(e.target.value)}>
                    <option value="">Select a goal</option>
                    {goals.items.map(g => <option key={g.id} value={g.id}>{g.name || g.type}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm text-gray-700">Note</span>
                  <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="optional" value={form.note||''} onChange={(e)=> setForm({ ...form, note: e.target.value })} />
                </label>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className={`rounded-md px-4 py-2 text-white ${canSave ? 'bg-black' : 'bg-gray-400 cursor-not-allowed'}`} onClick={save} disabled={!canSave}>Save</button>
            <button className="rounded-md border px-4 py-2" onClick={()=> { setForm({ date: nowLocalDateTime(), amount: '', category: form.category || '', account: form.account || 'Cash', description: '', note: '' }); setGoalId(''); amountRef.current?.focus(); }}>Clear</button>
            <span className="text-xs text-gray-500">Press Enter to save</span>
          </div>
        </div>
      </Section>

      <Section title={`Calendar • ${formatMonth(monthKey)}`}>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button className="rounded-md border px-3 py-1" onClick={()=> shiftMonth(-1)}>Prev</button>
            <button className="rounded-md border px-3 py-1" onClick={()=> shiftMonth(1)}>Next</button>
          </div>
          <div className="text-sm text-gray-700 tabular-nums">Total: {formatCurrency(totalMonth)} • Avg/day: {formatCurrency(avgPerDay)}</div>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-2 text-sm">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => <div key={d} className="text-gray-500">{d}</div>)}
          {days.map(d => {
            if (d === null) return <div key={Math.random()} />;
            const key = `${monthKey}-${String(d).padStart(2,'0')}`;
            const list = byDate[key] || [];
            const sum = list.reduce((s,e)=> s+(parseFloat(e.amount||'0')||0),0);
            const isSel = selectedDate === key;
            return (
              <button key={key} onClick={()=> setSelectedDate(key)} className={`rounded-md border p-2 text-left ${isSel ? 'border-black' : ''}`}>
                <div className="text-xs text-gray-500">{d}</div>
                <div className="mt-2 text-xs tabular-nums">{sum ? formatCurrency(sum) : ''}</div>
              </button>
            );
          })}
        </div>

        {selectedDate && (
          <div className="mt-3">
            <div className="font-medium">Entries on {selectedDate}</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Account</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Description</th>
                    <th className="py-2 pr-4">Note</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {(byDate[selectedDate]||[]).map((e: any) => (
                    <tr key={e.id} className="border-top">
                      <td className="py-2 pr-4">{fmtTime(e.date)}</td>
                      <td className="py-2 pr-4">{e.category}</td>
                      <td className="py-2 pr-4">{e.account || e.mode}</td>
                      <td className="py-2 pr-4 tabular-nums">{formatCurrency(parseFloat(e.amount||'0')||0)}</td>
                      <td className="py-2 pr-4">{e.description||''}</td>
                      <td className="py-2 pr-4">{e.note||e.notes||''}</td>
                      <td className="py-2 text-right"><button className="text-red-600" onClick={()=> expenses.remove(e.id)}>Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Section>

      <Section title="Stats (this month)">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-600 mb-2">By category</div>
            <div className="space-y-2">
              {catDist.length === 0 && <div className="text-sm text-gray-500">No spending yet</div>}
              {catDist.map(x => {
                const pct = totalMonth ? Math.round((x.val/totalMonth)*100) : 0;
                return (
                  <div key={x.cat}>
                    <div className="flex items-center justify-between text-sm">
                      <span>{x.cat}</span>
                      <span className="tabular-nums text-gray-700">{formatCurrency(x.val)} ({pct}%)</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-gray-200"><div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-2">By account</div>
            <div className="space-y-2">
              {['Cash','Card'].map(a => {
                const val = accountTotals[a] || 0;
                const pct = totalMonth ? Math.round((val/totalMonth)*100) : 0;
                return (
                  <div key={a}>
                    <div className="flex items-center justify-between text-sm">
                      <span>{a}</span>
                      <span className="tabular-nums text-gray-700">{formatCurrency(val)} ({pct}%)</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-gray-200"><div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
              <div className="mt-3 text-sm text-gray-700">Top category: {topCat}</div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
<button className="rounded-md border px-3 py-2 hover:border-indigo-300 hover:bg-indigo-50" onClick={exportCsv}>Export CSV</button>
<button className="rounded-md border px-3 py-2 hover:border-indigo-300 hover:bg-indigo-50" onClick={exportPrint}>Export PDF</button>
        </div>
      </Section>

      <Section title="Today’s expenses">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Account</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Description</th>
                <th className="py-2 pr-4">Note</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {todays.map((e: any) => (
                <tr key={e.id} className="border-t">
                  <td className="py-2 pr-4">{fmtTime(e.date)}</td>
                  <td className="py-2 pr-4">{e.category}</td>
                  <td className="py-2 pr-4">{e.account || e.mode}</td>
                  <td className="py-2 pr-4 tabular-nums">{formatCurrency(parseFloat(e.amount||'0')||0)}</td>
                  <td className="py-2 pr-4">{e.description||''}</td>
                  <td className="py-2 pr-4">{e.note||e.notes||''}</td>
                  <td className="py-2 text-right"><button className="text-red-600" onClick={()=> expenses.remove(e.id)}>Delete</button></td>
                </tr>
              ))}
              {todays.length === 0 && (
                <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={7}>No expenses today</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Recent goal contributions">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {goals.items.map((g: any) => {
            const target = parseFloat(g.target||'0')||0;
            const saved = parseFloat(g.saved||'0')||0;
            const pct = target ? Math.min(100, Math.round((saved/target)*100)) : 0;
            return (
              <div key={g.id} className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{g.name || g.type}</div>
                  <div className="text-sm tabular-nums">{formatCurrency(saved)} / {formatCurrency(target)} ({pct}%)</div>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-gray-200"><div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
          {goals.items.length === 0 && <div className="text-sm text-gray-500">No goals yet. Add goals in Major Purchase Planning.</div>}
        </div>
      </Section>
    </div>
  );
}

function formatMonth(ym: string) {
  const [y,m] = ym.split('-').map(n=>parseInt(n));
  const d = new Date(y, m-1, 1);
  return d.toLocaleString(undefined, { month: 'long', year: 'numeric' });
}

function buildMonthDays(ym: string) {
  const [y,m] = ym.split('-').map(n=>parseInt(n));
  const first = new Date(y, m-1, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells: (number|null)[] = Array(startWeekday).fill(null);
  for (let d=1; d<=daysInMonth; d++) cells.push(d);
  return cells;
}

function nowLocalDateTime() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtTime(x: string) {
  try {
    const d = new Date(x);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return x;
  }
}
