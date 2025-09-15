import React from 'react';
import { useLocalList, useLocalState } from '../lib/hooks';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

type LifeEvent = { date: string; title: string; tag?: string; color?: string; note?: string };

export default function Life() {
  const [birth, setBirth] = useLocalState<string>('life:birth', '');
  const [lifeYears, setLifeYears] = useLocalState<number>('life:years', 90);
  const events = useLocalList<LifeEvent>('life:events', []);

  const today = new Date();
  const todayStr = toISODate(today);

  const [monthKey, setMonthKey] = React.useState<string>(todayStr.slice(0, 7));
  const [selectedDate, setSelectedDate] = React.useState<string>(todayStr);

  React.useEffect(() => {
    // Keep selectedDate within month when month changes
    if (!selectedDate.startsWith(monthKey)) {
      const d = new Date(`${monthKey}-01T00:00:00`);
      setSelectedDate(toISODate(d));
    }
  }, [monthKey]);

  const birthDate = parseISODate(birth);
  const ageInfo = birthDate ? computeAgeInfo(birthDate, today) : null;
  const expectedEnd = birthDate ? new Date(birthDate.getFullYear() + lifeYears, birthDate.getMonth(), birthDate.getDate()) : null;
  const totalDaysPlanned = birthDate && expectedEnd ? diffDays(birthDate, expectedEnd) : lifeYears * 365;
  const daysLived = birthDate ? diffDays(birthDate, today) : 0;
  const lifePct = totalDaysPlanned ? Math.min(100, Math.round((daysLived / totalDaysPlanned) * 100)) : 0;

  const days = buildMonthDays(monthKey);

  // Year-at-a-glance state (defaults to current year)
  const [yearView, setYearView] = React.useState<number>(today.getFullYear());

  const eventsByDate: Record<string, (LifeEvent & { id: string })[]> = {};
  for (const e of events.items) {
    (eventsByDate[e.date] ||= []).push(e as any);
  }

  function shiftMonth(delta: number) {
    const [y, m] = monthKey.split('-').map((n) => parseInt(n));
    const d = new Date(y, m - 1 + delta, 1);
    setMonthKey(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  const [ev, setEv] = React.useState<{ title: string; tag: string; color: string; note: string }>({ title: '', tag: '', color: '#111827', note: '' });
  function addEvent(forDate: string) {
    if (!ev.title.trim()) return;
    events.add({ date: forDate, title: ev.title.trim(), tag: ev.tag.trim(), color: ev.color, note: ev.note.trim() });
    setEv({ title: '', tag: '', color: '#111827', note: '' });
  }

  function exportCsv() {
    const rows = [['date', 'title', 'tag', 'color', 'note'] as (string | number)[]];
    const sorted = [...events.items].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    for (const e of sorted) rows.push([e.date || '', e.title || '', e.tag || '', e.color || '', e.note || '']);
    downloadCsv(rows, 'life-events.csv');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Life in Days</h1>

      <Section title="Summary">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card title="Age" value={ageInfo ? ageInfo.human : 'Set birth date below'} subtitle={birth ? `Born ${birth}` : '—'} />
          <Card title="Days lived" value={tab(daysLived)} subtitle={totalDaysPlanned ? `${tab(totalDaysPlanned - daysLived)} days remaining` : '—'} />
          <div className="rounded-md border p-3">
            <div className="text-sm text-gray-600">Life progress</div>
            <div className="text-xl font-semibold tabular-nums">{lifePct}%</div>
            <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
              <div className="h-2 rounded-full bg-black" style={{ width: `${lifePct}%` }} />
            </div>
            <div className="mt-1 text-xs text-gray-600">Target lifespan: {lifeYears} years</div>
          </div>
        </div>
      </Section>

      <Section title="Settings">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <label className="block">
            <span className="text-gray-700">Birth date</span>
            <input type="date" className="mt-1 w-full rounded-md border px-3 py-2" value={birth} onChange={(e) => setBirth(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-gray-700">Target lifespan (years)</span>
            <input type="number" min={1} className="mt-1 w-full rounded-md border px-3 py-2" value={lifeYears} onChange={(e) => setLifeYears(parseInt(e.target.value) || 0)} />
          </label>
          <div className="flex items-end">
            <div className="space-x-2">
              <button className="rounded-md border px-3 py-2" onClick={() => setMonthKey(todayStr.slice(0, 7))}>Go to current month</button>
              <button className="rounded-md border px-3 py-2" onClick={() => setSelectedDate(todayStr)}>Select today</button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Add life event">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <label className="block">
            <span className="text-sm text-gray-700">Date</span>
            <input type="date" className="mt-1 w-full rounded-md border px-3 py-2" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Title</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="e.g., Met my best friend" value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Tag</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="e.g., Family, Travel" value={ev.tag} onChange={(e) => setEv({ ...ev, tag: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Color</span>
            <input type="color" className="mt-1 w-full rounded-md border px-3 py-2 h-10" value={ev.color} onChange={(e) => setEv({ ...ev, color: e.target.value })} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Note</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="optional" value={ev.note} onChange={(e) => setEv({ ...ev, note: e.target.value })} />
          </label>
          <div className="md:col-span-2">
            <button className={`rounded-md px-4 py-2 text-white ${ev.title.trim() ? 'bg-black' : 'bg-gray-400 cursor-not-allowed'}`} disabled={!ev.title.trim()} onClick={() => addEvent(selectedDate)}>Save</button>
          </div>
        </div>
      </Section>

      <Section title={`Year at a glance • ${yearView}`}>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button className="rounded-md border px-3 py-1" onClick={() => setYearView(yearView - 1)}>Prev</button>
            <button className="rounded-md border px-3 py-1" onClick={() => setYearView(yearView + 1)}>Next</button>
          </div>
          <div className="text-sm text-gray-700">Click any date to select and jump</div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 12 }, (_, mi) => mi).map((mi) => (
            <div key={mi} className="rounded-lg border p-3">
<div className="text-sm font-medium mb-2 text-indigo-700">{monthName(yearView, mi)}</div>
              <div className="grid grid-cols-7 gap-1 text-[11px] md:text-[10px]">
                {['S','M','T','W','T','F','S'].map((d) => (
                  <div key={d} className="text-gray-400 text-center">{d}</div>
                ))}
                {buildMonthDays(`${yearView}-${String(mi + 1).padStart(2,'0')}`).map((d, idx) => {
                  if (d === null) return <div key={`pad-${idx}`} />;
                  const dkey = `${yearView}-${String(mi + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                  const list = eventsByDate[dkey] || [];
                  const color = list[0]?.color as string | undefined;
                  const isSel = selectedDate === dkey;
                  const inLife = !birthDate || !expectedEnd ? true : (new Date(dkey) >= stripTime(birthDate) && new Date(dkey) <= stripTime(expectedEnd));
                  return (
                    <button
                      key={dkey}
                      onClick={() => { setSelectedDate(dkey); setMonthKey(`${yearView}-${String(mi + 1).padStart(2,'0')}`); }}
                      className={`flex items-center justify-center h-7 w-7 md:h-6 md:w-6 rounded outline-none ${isSel ? 'ring-1 ring-black' : ''} ${inLife ? '' : 'opacity-40'}`}
                      style={list.length ? { backgroundColor: color || '#fde68a', color: '#fff' } : { backgroundColor: '#fff', color: '#111' }}
                      title={list.length ? `${list.length} event(s)` : ''}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={`Calendar • ${formatMonth(monthKey)}`}>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button className="rounded-md border px-3 py-1" onClick={() => shiftMonth(-1)}>Prev</button>
            <button className="rounded-md border px-3 py-1" onClick={() => shiftMonth(1)}>Next</button>
          </div>
          {birthDate ? (
            <div className="text-sm text-gray-700 tabular-nums">Day #{tab(diffDays(birthDate, parseISODate(selectedDate)!))} of your life</div>
          ) : <div className="text-sm text-gray-500">Set birth date to compute day count</div>}
        </div>

        <div className="mt-3 grid grid-cols-7 gap-2 text-sm">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-gray-500">{d}</div>
          ))}
          {days.map((d, idx) => {
            if (d === null) return <div key={`pad-${idx}`} />;
            const dkey = `${monthKey}-${String(d).padStart(2, '0')}`;
            const list = eventsByDate[dkey] || [];
            const isSel = selectedDate === dkey;
            const inLife = !birthDate || !expectedEnd ? true : (new Date(dkey) >= stripTime(birthDate) && new Date(dkey) <= stripTime(expectedEnd));
            return (
              <button key={dkey} onClick={() => setSelectedDate(dkey)} className={`rounded-md border p-2 text-left ${isSel ? 'border-black' : ''} ${inLife ? '' : 'opacity-50'}`}>
                <div className="text-xs text-gray-500">{d}</div>
                {list.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {list.slice(0, 3).map((e) => (
                      <span key={e.id} className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: e.color || '#111827' }} />
                    ))}
                    {list.length > 3 && <span className="text-[10px] text-gray-600">+{list.length - 3}</span>}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <div className="rounded-md border p-3">
            <div className="flex items-center justify-between">
              <div className="font-medium">Events on {selectedDate}</div>
              <div><button className="rounded-md border px-3 py-1 text-sm" onClick={exportCsv}>Export CSV</button></div>
            </div>
            <div className="mt-2 space-y-2">
              {(eventsByDate[selectedDate] || []).map((e) => (
                <div key={e.id} className="flex items-start justify-between rounded-md border p-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: e.color || '#111827' }} />
                      <span className="font-medium">{e.title}</span>
                      {e.tag ? <span className="rounded-full border px-2 py-0.5 text-xs">{e.tag}</span> : null}
                    </div>
                    {e.note ? <div className="mt-1 text-sm text-gray-600">{e.note}</div> : null}
                  </div>
                  <button className="text-red-600 text-sm" onClick={() => events.remove(e.id)}>Delete</button>
                </div>
              ))}
              {(eventsByDate[selectedDate] || []).length === 0 && (
                <div className="text-sm text-gray-500">No events yet.</div>
              )}
            </div>
          </div>
        </div>
      </Section>

      <Section title="All special days">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Day #</th>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Tag</th>
                <th className="py-2 pr-4">Note</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {[...events.items]
                .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
                .map((e) => (
                  <tr key={e.id} className="border-t">
                    <td className="py-2 pr-4">{e.date}</td>
                    <td className="py-2 pr-4 tabular-nums">{birthDate ? tab(diffDays(birthDate, parseISODate(e.date)!)) : '—'}</td>
                    <td className="py-2 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: e.color || '#111827' }} />
                        {e.title}
                      </div>
                    </td>
                    <td className="py-2 pr-4">{e.tag || '—'}</td>
                    <td className="py-2 pr-4">{e.note || ''}</td>
                    <td className="py-2 text-right"><button className="text-red-600" onClick={() => events.remove(e.id)}>Delete</button></td>
                  </tr>
                ))}
              {events.items.length === 0 && (
                <tr>
                  <td className="py-2 pr-4 text-sm text-gray-500" colSpan={6}>No events yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function Card({ title, value, subtitle }: { title: string; value: string | number; subtitle?: string }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-sm text-gray-600">{title}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      {subtitle ? <div className="mt-1 text-xs text-gray-600">{subtitle}</div> : null}
    </div>
  );
}

function buildMonthDays(ym: string) {
  const [y, m] = ym.split('-').map((n) => parseInt(n));
  const first = new Date(y, m - 1, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells: (number | null)[] = Array(startWeekday).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

function toISODate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseISODate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function stripTime(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function diffDays(a: Date, b: Date) {
  const aUTC = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const bUTC = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  const ms = 24 * 60 * 60 * 1000;
  return Math.floor((bUTC - aUTC) / ms) + 1; // inclusive day count
}

function computeAgeInfo(birth: Date, ref: Date) {
  let years = ref.getFullYear() - birth.getFullYear();
  const mDiff = ref.getMonth() - birth.getMonth();
  const dDiff = ref.getDate() - birth.getDate();
  if (mDiff < 0 || (mDiff === 0 && dDiff < 0)) years--;

  const lastBirthday = new Date(birth.getFullYear() + years, birth.getMonth(), birth.getDate());
  let months = ref.getMonth() - lastBirthday.getMonth();
  if (months < 0) months += 12;

  const monthStart = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const days = diffDays(lastBirthday > monthStart ? lastBirthday : monthStart, ref);

  return { years, months, days, human: `${years}y ${months}m ${days}d` };
}

function formatMonth(ym: string) {
  const [y, m] = ym.split('-').map((n) => parseInt(n));
  const d = new Date(y, m - 1, 1);
  return d.toLocaleString(undefined, { month: 'long', year: 'numeric' });
}

function monthName(year: number, monthIndex0: number) {
  const d = new Date(year, monthIndex0, 1);
  return d.toLocaleString(undefined, { month: 'long' });
}

function tab(n: number) { return new Intl.NumberFormat('en-IN').format(Math.max(0, Math.floor(n))); }

function downloadCsv(rows: (string | number)[][], filename: string) {
  const csv = rows.map((r) => r.map((f) => `"${String(f ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

