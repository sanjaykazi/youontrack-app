import React from 'react';
import { Link } from 'react-router-dom';
import { useLocalList } from '../lib/hooks';
import { formatCurrency, computeFinance, percent } from '../lib/finance';
import { seedDemoData } from '../lib/demo';

function Card({ title, children, to }: { title: string; children: React.ReactNode; to?: string }) {
  const content = (
    <div className="rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        {to ? <Link to={to} className="text-sm text-gray-500 hover:text-gray-900">View</Link> : null}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
  return content;
}

export default function Home() {
  // Lightweight reads from local storage lists to build a dashboard snapshot
  // Seed demo data once if everything is empty
  const seededRef = React.useRef(false);
  React.useEffect(() => {
    if (seededRef.current) return;
    const keys = ['fin:expense','fin:budget','fin:net','purch:goals','util:bills','fit:gym'];
    const empty = keys.every(k => {
      try { const arr = JSON.parse(localStorage.getItem(k) || '[]'); return !Array.isArray(arr) || arr.length === 0; } catch { return true; }
    });
    if (empty) {
      seedDemoData(false);
      seededRef.current = true;
      // force a re-render by updating a state
      setTick(t => t + 1);
    }
  }, []);

  const [tick, setTick] = React.useState(0);

  const expenses = JSON.parse(localStorage.getItem('fin:expense') || '[]');
  const budgets = JSON.parse(localStorage.getItem('fin:budget') || '[]');
  const nets = JSON.parse(localStorage.getItem('fin:net') || '[]');
  const goals = JSON.parse(localStorage.getItem('purch:goals') || '[]');
  const bills = JSON.parse(localStorage.getItem('util:bills') || '[]');
  const fitnessGym = JSON.parse(localStorage.getItem('fit:gym') || '[]');
  const fitnessCardio = JSON.parse(localStorage.getItem('fit:cardio') || '[]');
  const invest = JSON.parse(localStorage.getItem('fin:invest') || '[]');
  const insurance = JSON.parse(localStorage.getItem('fin:insurance') || '[]');
  const books = JSON.parse(localStorage.getItem('learn:books') || '[]');
  const courses = JSON.parse(localStorage.getItem('learn:courses') || '[]');
  const habits = JSON.parse(localStorage.getItem('learn:habits') || '[]');
  const dates = JSON.parse(localStorage.getItem('util:dates') || '[]');
  const contacts = JSON.parse(localStorage.getItem('util:contacts') || '[]');
  const docs = JSON.parse(localStorage.getItem('util:docs') || '[]');
  const plan = JSON.parse(localStorage.getItem('youontrack:plan') || 'null');
  const planPeriod = JSON.parse(localStorage.getItem('youontrack:plan:period') || '"monthly"');

  const monthNow = new Date().toISOString().slice(0,7);
  const totalExpense = expenses.reduce((sum: number, e: any) => sum + (parseFloat(e.amount)||0), 0);
  const totalPlanned = budgets.filter((b:any)=>b.month===monthNow).reduce((s:number,b:any)=> s + (parseFloat(b.planned)||0), 0);
  const latestNet = nets[0];
  const goalProgress = goals.map((g:any)=>({ name: g.name || g.type, pct: (parseFloat(g.target)||0)? Math.min(100, Math.round(((parseFloat(g.saved)||0)/(parseFloat(g.target)||1))*100)) : 0 })).slice(0,3);
  const upcomingBills = bills.slice(0,5);
  const recentGym = fitnessGym.slice(0,5);
  const recentRun = fitnessCardio[0];

  // Investments summary
  const investTotalsByClass: Record<string, number> = {};
  let investTotal = 0;
  for (const it of invest) {
    const val = parseFloat(it.value) || parseFloat(it.amount) || 0;
    investTotal += val;
    const cls = it.class || 'Other';
    investTotalsByClass[cls] = (investTotalsByClass[cls] || 0) + val;
  }
  const investTop = Object.entries(investTotalsByClass)
    .sort((a,b)=>b[1]-a[1])
    .slice(0,3)
    .map(([cls, val])=> ({ cls, pct: investTotal ? Math.round((val/investTotal)*100) : 0 }));

  // Insurance — next renewal
  const today = new Date().toISOString().slice(0,10);
  const nextPolicy = [...insurance]
    .map((p:any)=> ({...p, _date: p.renewal}))
    .filter((p:any)=> p._date && p._date >= today)
    .sort((a:any,b:any)=> a._date.localeCompare(b._date))[0];

  // Learning highlights
  const topCourse = courses[0];
  const booksCount = books.length;
  const bestStreak = habits.reduce((m:number,h:any)=> Math.max(m, parseFloat(h.streak)||0), 0);
  const avgSuccess = habits.length ? Math.round(habits.reduce((s:number,h:any)=> s + (parseFloat(h.success)||0), 0)/habits.length) : 0;

  // Next important date
  const nextDate = [...dates]
    .filter((d:any)=> d.date && d.date >= today)
    .sort((a:any,b:any)=> a.date.localeCompare(b.date))[0];

  // Ratios snapshot from Plan
  let ratios: { savingsRate?: number; efMonths?: number; dtiGross?: number | null } = {};
  try {
    if (plan) {
      const toMonthly = (v:number)=> planPeriod === 'annual' ? v/12 : v;
      const monthlyInput = {
        grossIncomeMonthly: toMonthly(plan.grossIncomeMonthly||0),
        netIncomeMonthly: toMonthly(plan.netIncomeMonthly||0),
        essentialExpensesMonthly: toMonthly(plan.essentialExpensesMonthly||0),
        discretionaryExpensesMonthly: toMonthly(plan.discretionaryExpensesMonthly||0),
        debtPaymentsMonthly: toMonthly(plan.debtPaymentsMonthly||0),
        liquidSavings: plan.liquidSavings||0,
        targetEmergencyFundMonths: plan.targetEmergencyFundMonths||6,
        targetSavingsRatePct: plan.targetSavingsRatePct||20,
      };
      const c = computeFinance(monthlyInput as any);
      ratios = {
        savingsRate: percent(c.savingsRate),
        efMonths: c.emergencyFundMonthsCovered,
        dtiGross: c.dtiGross != null ? percent(c.dtiGross) : null,
      };
    }
  } catch {}

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">YouOnTrack</h1>
          <p className="mt-2 text-gray-600">Your personal overall tracker — finances, fitness, goals, and more.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/modules" className="rounded-md border px-3 py-2 text-sm">Explore modules</Link>
          <Link to="/plan" className="rounded-md bg-black px-3 py-2 text-sm text-white">Plan now</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="This month: Expenses vs Budget" to="/finance">
          <div className="flex items-center gap-3">
            <div className="h-2 w-full rounded-full bg-gray-200">
              <div className="h-2 rounded-full bg-black" style={{ width: `${totalPlanned? Math.min(100, Math.round((totalExpense/totalPlanned)*100)) : 0}%` }} />
            </div>
            <div className="text-sm tabular-nums text-gray-700">{formatCurrency(totalExpense)} / {formatCurrency(totalPlanned)}</div>
          </div>
        </Card>

        <Card title="Latest net worth" to="/finance">
          <div className="text-2xl font-semibold tabular-nums">{latestNet ? formatCurrency((parseFloat(latestNet.assets)||0) - (parseFloat(latestNet.liabilities)||0)) : '—'}</div>
          <div className="mt-1 text-sm text-gray-500">{latestNet ? latestNet.date : 'Add a snapshot'}</div>
        </Card>

        <Card title="Top goals" to="/purchases">
          <div className="space-y-2">
            {goalProgress.length ? goalProgress.map((g:any, i:number)=> (
              <div key={i} className="text-sm">
                <div className="flex items-center justify-between">
                  <span className="truncate mr-2">{g.name}</span>
                  <span className="tabular-nums">{g.pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-gray-200">
                  <div className="h-2 rounded-full bg-black" style={{ width: `${g.pct}%` }} />
                </div>
              </div>
            )) : <div className="text-sm text-gray-500">Add a goal to see progress</div>}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Investments allocation" to="/finance">
          {investTotal ? (
            <div className="text-sm space-y-2">
              <div className="text-gray-700">Total: <span className="tabular-nums font-medium">{formatCurrency(investTotal)}</span></div>
              {investTop.map((t:any)=> (
                <div key={t.cls} className="flex items-center justify-between">
                  <span>{t.cls}</span>
                  <span className="tabular-nums">{t.pct}%</span>
                </div>
              ))}
            </div>
          ) : <div className="text-sm text-gray-500">Add investments to see allocation</div>}
        </Card>

        <Card title="Insurance renewal" to="/finance">
          {nextPolicy ? (
            <div className="text-sm">
              <div>{nextPolicy.type}</div>
              <div className="text-gray-500">Renewal: {nextPolicy.renewal} • Premium {formatCurrency(parseFloat(nextPolicy.premium)||0)}</div>
            </div>
          ) : <div className="text-sm text-gray-500">No upcoming renewals</div>}
        </Card>

        <Card title="Ratios snapshot" to="/ratios">
          {ratios.savingsRate != null ? (
            <div className="text-sm space-y-1">
              <div className="flex items-center justify-between"><span>Savings rate</span><span className="tabular-nums">{Math.round(ratios.savingsRate!)}%</span></div>
              <div className="flex items-center justify-between"><span>EF coverage</span><span className="tabular-nums">{(ratios.efMonths||0).toFixed(1)} mo</span></div>
              <div className="flex items-center justify-between"><span>DTI (gross)</span><span className="tabular-nums">{ratios.dtiGross!=null? Math.round(ratios.dtiGross): '—'}%</span></div>
            </div>
          ) : <div className="text-sm text-gray-500">Add salary on Plan to see ratios</div>}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Upcoming bills" to="/utilities">
          <ul className="text-sm space-y-2">
            {upcomingBills.length ? upcomingBills.map((b:any)=> (
              <li key={b.id} className="flex items-center justify-between">
                <span className="truncate mr-2">{b.title}</span>
                <span className="tabular-nums">{formatCurrency(parseFloat(b.amount)||0)}</span>
              </li>
            )) : <li className="text-gray-500">No bills yet</li>}
          </ul>
        </Card>

        <Card title="Next important date" to="/utilities">
          {nextDate ? (
            <div className="text-sm">
              <div>{nextDate.title}</div>
              <div className="text-gray-500">{nextDate.date}</div>
            </div>
          ) : <div className="text-sm text-gray-500">No upcoming dates</div>}
        </Card>

        <Card title="Emergency contact" to="/utilities">
          {contacts.length ? (
            <div className="text-sm">
              <div>{contacts[0].name} — {contacts[0].relation}</div>
              <div className="text-gray-500">{contacts[0].phone}</div>
            </div>
          ) : <div className="text-sm text-gray-500">Add a contact</div>}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Recent workouts" to="/fitness">
          <ul className="text-sm space-y-2">
            {recentGym.length ? recentGym.map((w:any)=> (
              <li key={w.id} className="flex items-center justify-between">
                <span className="truncate mr-2">{w.activity || 'Workout'}</span>
                <span className="text-gray-500">{w.date}</span>
              </li>
            )) : <li className="text-gray-500">Add your first workout</li>}
          </ul>
        </Card>

        <Card title="Last cardio" to="/fitness">
          {recentRun ? (
            <div className="text-sm">
              <div>{recentRun.activity} — {recentRun.distance} in {recentRun.duration}</div>
              <div className="text-gray-500">{recentRun.date}</div>
            </div>
          ) : <div className="text-sm text-gray-500">No cardio yet</div>}
        </Card>

        <Card title="Docs & learning" to="/learning">
          <div className="text-sm space-y-1">
            <div>Books: <span className="tabular-nums">{booksCount}</span></div>
            <div>Top course: {topCourse ? `${topCourse.name} • ${topCourse.progress}%` : '—'}</div>
            <div>Habits: best streak {bestStreak} • avg success {avgSuccess}%</div>
            <div>Docs stored: <span className="tabular-nums">{docs.length}</span></div>
          </div>
        </Card>
      </div>
    </section>
  );
}

