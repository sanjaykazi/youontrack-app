import React from 'react';
import { useLocalList, useLocalState } from '../lib/hooks';

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-medium">{title}</h2>
        {subtitle ? <div className="text-xs text-gray-500">{subtitle}</div> : null}
      </div>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

type Book = { title: string; author: string; pages?: string; status?: 'Reading'|'Completed'|'On Hold'; notes?: string };
type ReadSession = { bookId: string; date: string; durationMin: number; note?: string };

export default function Books() {
  const books = useLocalList<Book>('learn:books', []);
  const sessions = useLocalList<ReadSession>('learn:reading', []);

  // Library add form
  const [newBook, setNewBook] = React.useState<Book>({ title: '', author: '', pages: '', status: 'Reading', notes: '' });

  function addBook() {
    if (!newBook.title.trim()) return;
    books.add(newBook);
    setNewBook({ title: '', author: '', pages: '', status: 'Reading', notes: '' });
  }

  function totalMinFor(bookId: string) {
    return sessions.items.filter(s => s.bookId === bookId).reduce((s, r) => s + (r.durationMin || 0), 0);
  }

  // Reading timer
  const [selectedBookId, setSelectedBookId] = React.useState<string>('');
  const [note, setNote] = React.useState('');
  const [startTs, setStartTs] = React.useState<number | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const [pace, setPace] = useLocalState<number>('learn:readingPaceMinPerPage', 1.5) as any;

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('learn:timer:reading');
      if (raw) {
        const st = JSON.parse(raw);
        setSelectedBookId(st.selectedBookId || '');
        setNote(st.note || '');
        setStartTs(st.startTs ?? null);
        setElapsed(st.elapsed || 0);
        setRunning(st.running || false);
      }
    } catch {}
  }, []);
  React.useEffect(() => {
    try {
      localStorage.setItem('learn:timer:reading', JSON.stringify({ selectedBookId, note, startTs, elapsed, running }));
    } catch {}
  }, [selectedBookId, note, startTs, elapsed, running]);

  React.useEffect(() => {
    if (!running) return;
    const base = startTs ?? Date.now();
    const offset = startTs ? elapsed : 0;
    const id = setInterval(() => {
      setElapsed(Date.now() - base + offset);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  function start() {
    if (!selectedBookId) return;
    setStartTs(Date.now());
    setElapsed(0);
    setRunning(true);
  }
  function pause() { setRunning(false); }
  function resume() { if (selectedBookId) setRunning(true); }
  function resetTimer() { setRunning(false); setStartTs(null); setElapsed(0); setNote(''); }

  function finishAndSave() {
    if (!selectedBookId) return;
    const min = Math.max(1, Math.round(elapsed / 60000));
    sessions.add({ bookId: selectedBookId, date: nowLocalDateTime(), durationMin: min, note });
    resetTimer();
  }

  const lib = books.items;
  const selectedBook = lib.find(b => b.id === selectedBookId);

  // Derived progress for selected book
  const selPages = selectedBook ? parseFloat(selectedBook.pages || '0') || 0 : 0;
  const selTotalMin = selectedBook ? totalMinFor(selectedBook.id) : 0;
  const estTotalMin = selPages > 0 ? Math.round(selPages * (pace as number)) : 0;
  const remainingMin = estTotalMin > 0 ? Math.max(0, estTotalMin - selTotalMin) : 0;
  const selPct = estTotalMin > 0 ? Math.min(100, Math.round((selTotalMin / estTotalMin) * 100)) : 0;

  // Last 14 days mini chart data for selected book
  const last14 = getLastNDays(14);
  const series14 = last14.map(d => sessions.items.filter(s => s.bookId === selectedBookId && (s.date||'').slice(0,10) === d).reduce((sum, s) => sum + (s.durationMin||0), 0));

  function exportCsv() {
    const rows = [['date','book','author','minutes','note']];
    for (const s of sessions.items) {
      const b = lib.find(x => x.id === s.bookId);
      rows.push([s.date, b?.title || '', b?.author || '', String(s.durationMin), s.note || '']);
    }
    const csv = rows.map(r => r.map(field => `"${(field||'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'reading-sessions.csv'; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Books & Reading</h1>

      <Section title="Reading Timer" subtitle="Track focused reading with one click.">
        <div className="grid grid-cols-1 md:grid-cols-8 gap-3">
          <label className="block md:col-span-3">
            <span className="text-sm text-gray-700">Book</span>
            <select className="mt-1 w-full rounded-md border px-3 py-2" value={selectedBookId} onChange={(e)=> setSelectedBookId(e.target.value)}>
              <option value="">Select a book</option>
              {lib.map(b => <option key={b.id} value={b.id}>{b.title} {b.author ? `– ${b.author}` : ''}</option>)}
            </select>
          </label>
          <label className="block md:col-span-3">
            <span className="text-sm text-gray-700">Note (optional)</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={note} onChange={(e)=> setNote(e.target.value)} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Avg pace (min / page)</span>
            <input type="number" min={0.1} step={0.1} className="mt-1 w-full rounded-md border px-3 py-2" value={pace as number} onChange={(e)=> (setPace as any)(parseFloat(e.target.value)||0)} />
          </label>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="text-3xl font-semibold tabular-nums tracking-tight">{formatElapsed(elapsed)}</div>
          {!running && elapsed === 0 && <button className="rounded-md bg-black px-4 py-2 text-white" onClick={start} disabled={!selectedBookId}>Start</button>}
          {running && <button className="rounded-md border px-4 py-2" onClick={pause}>Pause</button>}
          {!running && elapsed > 0 && <button className="rounded-md border px-4 py-2" onClick={resume} disabled={!selectedBookId}>Resume</button>}
          <button className="rounded-md border px-4 py-2" onClick={resetTimer} disabled={running}>Reset</button>
          <button className="rounded-md bg-emerald-600 px-4 py-2 text-white" onClick={finishAndSave} disabled={!selectedBookId || elapsed===0 || running}>Finish & Save</button>
        </div>
        {selectedBook && (
          <div className="mt-2 text-sm text-gray-600">Total time on “{selectedBook.title}”: {minsToStr(totalMinFor(selectedBook.id))}</div>
        )}
      </Section>

      {selectedBook && (
        <Section title="Progress" subtitle={selectedBook ? selectedBook.title : undefined}>
          <div className="space-y-2">
            <div className="text-sm text-gray-700">
              {selPages ? (
                <>
                  Pages: {selPages} • Pace: {(pace as number)} min/page
                </>
              ) : (
                <span className="text-gray-500">Add page count in Library to enable full progress</span>
              )}
            </div>
            <div className="rounded-md border p-3">
              <div className="flex items-center justify-between text-sm">
                <span>Read</span>
                <span className="tabular-nums">{minsToStr(selTotalMin)}{estTotalMin? ` / ${minsToStr(estTotalMin)} (${selPct}%)` : ''}</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                <div className="h-2 rounded-full bg-black dark:bg-indigo-500" style={{ width: `${selPct}%` }} />
              </div>
              {estTotalMin ? (
                <div className="mt-1 text-xs text-gray-600">Remaining: {minsToStr(remainingMin)}</div>
              ) : null}
            </div>

            <div>
              <div className="text-sm text-gray-600 mb-1">Last 14 days (minutes)</div>
              <BarChart data={series14} height={60} />
            </div>
          </div>
        </Section>
      )}

      <Section title="Library" subtitle="Create and manage your personal library.">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Title</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={newBook.title} onChange={(e)=> setNewBook({ ...newBook, title: e.target.value })} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Author</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={newBook.author} onChange={(e)=> setNewBook({ ...newBook, author: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Pages</span>
            <input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={newBook.pages||''} onChange={(e)=> setNewBook({ ...newBook, pages: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Status</span>
            <select className="mt-1 w-full rounded-md border px-3 py-2" value={newBook.status||'Reading'} onChange={(e)=> setNewBook({ ...newBook, status: e.target.value as any })}>
              <option>Reading</option>
              <option>Completed</option>
              <option>On Hold</option>
            </select>
          </label>
          <label className="block md:col-span-6">
            <span className="text-sm text-gray-700">Notes</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={newBook.notes||''} onChange={(e)=> setNewBook({ ...newBook, notes: e.target.value })} />
          </label>
        </div>
        <div className="mt-2 flex gap-2">
          <button className="rounded-md bg-black px-4 py-2 text-white" onClick={addBook}>Add Book</button>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {lib.map(b => {
            const total = totalMinFor(b.id);
            const pages = parseFloat(b.pages||'0')||0;
            const est = pages>0 ? Math.round(pages * (pace as number)) : 0;
            const pct = est? Math.min(100, Math.round((total/est)*100)) : 0;
            return (
              <div key={b.id} className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{b.title}</div>
                  <div className="text-sm text-gray-500">{b.author}</div>
                </div>
                <div className="mt-1 text-sm text-gray-600">{b.status || 'Reading'}{b.pages ? ` • ${b.pages} pages` : ''}</div>
                <div className="mt-1 text-sm">Total read: {minsToStr(total)}{est? ` / ${minsToStr(est)} (${pct}%)` : ''}</div>
                {est ? (
                  <div className="mt-2 h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700"><div className="h-2 rounded-full bg-black dark:bg-indigo-500" style={{ width: `${pct}%` }} /></div>
                ) : null}
                <div className="mt-2 flex gap-2">
                  <button className="rounded-md border px-3 py-1.5 text-sm" onClick={()=> setSelectedBookId(b.id)}>Select</button>
                  <button className="rounded-md border px-3 py-1.5 text-sm text-red-600" onClick={()=> books.remove(b.id)}>Delete</button>
                </div>
              </div>
            );
          })}
          {lib.length === 0 && <div className="text-sm text-gray-500">No books yet</div>}
        </div>
      </Section>

      <Section title="Reading Sessions" subtitle="Export or browse your history.">
        <div className="mb-2 flex gap-2">
          <button className="rounded-md border px-4 py-2" onClick={exportCsv}>Export CSV</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Book</th>
                <th className="py-2 pr-4">Minutes</th>
                <th className="py-2 pr-4">Note</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {sessions.items.slice().sort((a,b)=> (b.date||'').localeCompare(a.date||'')).map(s => {
                const b = lib.find(x => x.id === s.bookId);
                return (
                  <tr key={s.id} className="border-t">
                    <td className="py-2 pr-4 whitespace-nowrap">{fmtDateTime(s.date)}</td>
                    <td className="py-2 pr-4">{b?.title || '—'}</td>
                    <td className="py-2 pr-4 tabular-nums">{s.durationMin}</td>
                    <td className="py-2 pr-4">{s.note || ''}</td>
                    <td className="py-2 text-right"><button className="text-red-600" onClick={()=> sessions.remove(s.id)}>Delete</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function nowLocalDateTime() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatElapsed(ms: number) {
  const total = Math.floor(ms/1000);
  const h = Math.floor(total/3600);
  const m = Math.floor((total%3600)/60);
  const s = total%60;
  return `${h? h+'h ' : ''}${m}m ${s}s`;
}

function minsToStr(min: number) {
  const h = Math.floor(min/60);
  const m = min%60;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}

function fmtDateTime(x: string) {
  try { return new Date(x).toLocaleString(); } catch { return x; }
}

function getLastNDays(n: number): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i=n-1; i>=0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,'0');
    const day = String(d.getDate()).padStart(2,'0');
    days.push(`${y}-${m}-${day}`);
  }
  return days;
}

function BarChart({ data, height=60 }: { data: number[]; height?: number }) {
  const max = Math.max(1, ...data);
  const w = data.length * 10; // 8px bar + 2px gap
  let x = 0;
  const light = '#4f46e5';
  const dark = '#6366f1';
  return (
    <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true">
      {data.map((v, i) => {
        const h = Math.round((v/max) * (height-4));
        const y = height - h;
        const rect = <rect key={i} x={x} y={y} width={8} height={h} fill={window.document.documentElement.classList.contains('dark')? dark : light} rx={2} />;
        x += 10;
        return rect;
      })}
    </svg>
  );
}
