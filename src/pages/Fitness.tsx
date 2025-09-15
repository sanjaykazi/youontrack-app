import React from 'react';
import { useLocalList } from '../lib/hooks';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function Input({ type = 'text', placeholder, value, onChange }: any) {
  return (
    <input type={type} className="w-full rounded-md border px-3 py-2" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

export default function Fitness() {
  const gym = useLocalList<{ date: string; activity: string; sets: string; reps: string; weight: string; time: string; calories: string }>('fit:gym', []);
  const cardio = useLocalList<{ date: string; activity: string; distance: string; duration: string; calories: string }>('fit:cardio', []);
  const body = useLocalList<{ date: string; weight: string; bmi: string; bodyFat: string; muscle: string }>('fit:body', []);
  const food = useLocalList<{ date: string; calories: string; protein: string; carbs: string; fat: string; water: string }>('fit:food', []);
  const health = useLocalList<{ date: string; sleep: string; medicine: string; notes: string }>('fit:health', []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Fitness & Wellness</h1>

      <Section title="Live Timer">
        <Timer onSaveGym={(payload) => gym.add(payload)} onSaveCardio={(payload) => cardio.add(payload)} />
      </Section>

      <Section title="Gym / Exercise">
        <FormGym onAdd={gym.add} />
        <List items={gym.items} onRemove={gym.remove} fields={["date","activity","sets","reps","weight","time","calories"]} />
      </Section>

      <Section title="Cardio & Steps">
        <FormCardio onAdd={cardio.add} />
        <List items={cardio.items} onRemove={cardio.remove} fields={["date","activity","distance","duration","calories"]} />
      </Section>

      <Section title="Body Metrics">
        <FormBody onAdd={body.add} />
        <List items={body.items} onRemove={body.remove} fields={["date","weight","bmi","bodyFat","muscle"]} />
      </Section>

      <Section title="Food & Nutrition">
        <FormFood onAdd={food.add} />
        <List items={food.items} onRemove={food.remove} fields={["date","calories","protein","carbs","fat","water"]} />
      </Section>

      <Section title="Sleep, Medicine, Health">
        <FormHealth onAdd={health.add} />
        <List items={health.items} onRemove={health.remove} fields={["date","sleep","medicine","notes"]} />
      </Section>
    </div>
  );
}

function FormGym({ onAdd }: any) {
  const [f, s] = React.useState<any>({ date: '', activity: '', sets: '', reps: '', weight: '', time: '', calories: '' });
  return (
    <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
      <Input type="datetime-local" placeholder="When" value={f.date} onChange={(v: any) => s({ ...f, date: v })} />
      <Input placeholder="Activity" value={f.activity} onChange={(v: any) => s({ ...f, activity: v })} />
      <Input placeholder="Sets" value={f.sets} onChange={(v: any) => s({ ...f, sets: v })} />
      <Input placeholder="Reps" value={f.reps} onChange={(v: any) => s({ ...f, reps: v })} />
      <Input placeholder="Weight" value={f.weight} onChange={(v: any) => s({ ...f, weight: v })} />
      <Input placeholder="Time" value={f.time} onChange={(v: any) => s({ ...f, time: v })} />
      <Input placeholder="Calories" value={f.calories} onChange={(v: any) => s({ ...f, calories: v })} />
      <div className="col-span-2 md:col-span-7">
        <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(f); s({ date: '', activity: '', sets: '', reps: '', weight: '', time: '', calories: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function FormCardio({ onAdd }: any) {
  const [f, s] = React.useState<any>({ date: '', activity: '', distance: '', duration: '', calories: '' });
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      <Input type="datetime-local" placeholder="When" value={f.date} onChange={(v: any) => s({ ...f, date: v })} />
      <Input placeholder="Activity" value={f.activity} onChange={(v: any) => s({ ...f, activity: v })} />
      <Input placeholder="Distance" value={f.distance} onChange={(v: any) => s({ ...f, distance: v })} />
      <Input placeholder="Duration" value={f.duration} onChange={(v: any) => s({ ...f, duration: v })} />
      <Input placeholder="Calories" value={f.calories} onChange={(v: any) => s({ ...f, calories: v })} />
      <div className="col-span-2 md:col-span-5">
        <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(f); s({ date: '', activity: '', distance: '', duration: '', calories: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function FormBody({ onAdd }: any) {
  const [f, s] = React.useState<any>({ date: '', weight: '', bmi: '', bodyFat: '', muscle: '' });
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      <Input type="date" placeholder="Date" value={f.date} onChange={(v: any) => s({ ...f, date: v })} />
      <Input placeholder="Weight" value={f.weight} onChange={(v: any) => s({ ...f, weight: v })} />
      <Input placeholder="BMI" value={f.bmi} onChange={(v: any) => s({ ...f, bmi: v })} />
      <Input placeholder="Body Fat %" value={f.bodyFat} onChange={(v: any) => s({ ...f, bodyFat: v })} />
      <Input placeholder="Muscle Mass" value={f.muscle} onChange={(v: any) => s({ ...f, muscle: v })} />
      <div className="col-span-2 md:col-span-5">
        <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(f); s({ date: '', weight: '', bmi: '', bodyFat: '', muscle: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function FormFood({ onAdd }: any) {
  const [f, s] = React.useState<any>({ date: '', calories: '', protein: '', carbs: '', fat: '', water: '' });
  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
      <Input type="date" placeholder="Date" value={f.date} onChange={(v: any) => s({ ...f, date: v })} />
      <Input placeholder="Calories" value={f.calories} onChange={(v: any) => s({ ...f, calories: v })} />
      <Input placeholder="Protein (g)" value={f.protein} onChange={(v: any) => s({ ...f, protein: v })} />
      <Input placeholder="Carbs (g)" value={f.carbs} onChange={(v: any) => s({ ...f, carbs: v })} />
      <Input placeholder="Fat (g)" value={f.fat} onChange={(v: any) => s({ ...f, fat: v })} />
      <Input placeholder="Water (ml)" value={f.water} onChange={(v: any) => s({ ...f, water: v })} />
      <div className="col-span-2 md:col-span-6">
        <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(f); s({ date: '', calories: '', protein: '', carbs: '', fat: '', water: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function FormHealth({ onAdd }: any) {
  const [f, s] = React.useState<any>({ date: '', sleep: '', medicine: '', notes: '' });
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      <Input type="datetime-local" placeholder="When" value={f.date} onChange={(v: any) => s({ ...f, date: v })} />
      <Input placeholder="Sleep (hrs)" value={f.sleep} onChange={(v: any) => s({ ...f, sleep: v })} />
      <Input placeholder="Medicine" value={f.medicine} onChange={(v: any) => s({ ...f, medicine: v })} />
      <Input placeholder="Notes" value={f.notes} onChange={(v: any) => s({ ...f, notes: v })} />
      <div className="col-span-2 md:col-span-4">
        <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(f); s({ date: '', sleep: '', medicine: '', notes: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function List({ items, onRemove, fields }: any) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            {fields.map((f: string) => (<th key={f} className="py-2 pr-4 capitalize">{f}</th>))}
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it: any) => (
            <tr key={it.id} className="border-t">
              {fields.map((f: string) => (<td key={f} className="py-2 pr-4">{it[f]}</td>))}
              <td className="py-2 text-right">
                <button className="text-red-600" onClick={() => onRemove(it.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Timer component
function formatDuration(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts = [] as string[];
  if (h) parts.push(`${h}h`);
  parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
}

function nowLocalDateTime() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Timer({ onSaveGym, onSaveCardio }: { onSaveGym: (payload: any) => void; onSaveCardio: (payload: any) => void }) {
  const [activity, setActivity] = React.useState('Workout');
  const [logTo, setLogTo] = React.useState<'Gym'|'Cardio'>('Gym');
  const [calories, setCalories] = React.useState('');
  const [startTs, setStartTs] = React.useState<number | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [running, setRunning] = React.useState(false);

  // Persist timer state
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('fit:timer');
      if (raw) {
        const st = JSON.parse(raw);
        setActivity(st.activity || 'Workout');
        setLogTo(st.logTo || 'Gym');
        setCalories(st.calories || '');
        setStartTs(st.startTs ?? null);
        setElapsed(st.elapsed || 0);
        setRunning(st.running || false);
      }
    } catch {}
  }, []);
  React.useEffect(() => {
    try {
      localStorage.setItem('fit:timer', JSON.stringify({ activity, logTo, calories, startTs, elapsed, running }));
    } catch {}
  }, [activity, logTo, calories, startTs, elapsed, running]);

  React.useEffect(() => {
    if (!running) return;
    const base = startTs ?? Date.now();
    const offset = startTs ? elapsed : 0;
    const id = setInterval(() => {
      const now = Date.now();
      setElapsed(now - base + offset);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  function start() {
    setStartTs(Date.now());
    setElapsed(0);
    setRunning(true);
  }
  function pause() {
    setRunning(false);
  }
  function resume() {
    setRunning(true);
  }
  function reset() {
    setRunning(false);
    setStartTs(null);
    setElapsed(0);
  }
  const [savedMsg, setSavedMsg] = React.useState('');

  function save() {
    const dur = formatDuration(elapsed);
    const when = nowLocalDateTime();
    if (logTo === 'Gym') {
      onSaveGym({ date: when, activity, sets: '', reps: '', weight: '', time: dur, calories });
      setSavedMsg('Saved to Gym');
    } else {
      onSaveCardio({ date: when, activity, distance: '', duration: dur, calories });
      setSavedMsg('Saved to Cardio');
    }
    setTimeout(() => setSavedMsg(''), 2000);
    reset();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
        <label className="block md:col-span-2">
          <span className="text-sm text-gray-700">Activity</span>
          <input className="mt-1 w-full rounded-md border px-3 py-2" value={activity} onChange={(e)=> setActivity(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-sm text-gray-700">Log to</span>
          <select className="mt-1 w-full rounded-md border px-3 py-2" value={logTo} onChange={(e)=> setLogTo(e.target.value as any)}>
            <option>Gym</option>
            <option>Cardio</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm text-gray-700">Calories (optional)</span>
          <input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={calories} onChange={(e)=> setCalories(e.target.value)} />
        </label>
        <div className="flex items-end">
          <div className="text-2xl font-semibold tabular-nums">{formatDuration(elapsed)}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {!running && elapsed === 0 && <button className="rounded-md bg-black px-3 py-2 text-white" onClick={start}>Start</button>}
        {running && <button className="rounded-md border px-3 py-2" onClick={pause}>Pause</button>}
        {!running && elapsed > 0 && <button className="rounded-md border px-3 py-2" onClick={resume}>Resume</button>}
        <button className="rounded-md border px-3 py-2" onClick={reset} disabled={running}>Reset</button>
        <button className="rounded-md bg-emerald-600 px-3 py-2 text-white" onClick={save} disabled={elapsed === 0}>Finish & Save</button>
        {savedMsg && <span className="text-sm text-emerald-700">{savedMsg}</span>}
      </div>
    </div>
  );
}

