type AnyRec = Record<string, any>;

function id() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function pad(n: number) {
  return n.toString().padStart(2, '0');
}

function fmtDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtDT(d: Date) {
  return `${fmtDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function setIfEmpty(key: string, data: AnyRec[], force: boolean) {
  try {
    const raw = localStorage.getItem(key);
    if (!force && raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length > 0) return; // keep existing
    }
  } catch {}
  localStorage.setItem(key, JSON.stringify(data));
}

export function seedDemoData(force = false) {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const d = (daysAgo: number) => {
    const t = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    return t;
  };

  // Finance: expenses
  const expenses = [
    { id: id(), date: fmtDT(d(1)), amount: '1200', category: 'Food', mode: 'UPI', repeat: 'none', notes: 'Lunch outside' },
    { id: id(), date: fmtDT(d(2)), amount: '3500', category: 'Transport', mode: 'Card', repeat: 'none', notes: 'Fuel' },
    { id: id(), date: fmtDT(d(3)), amount: '899', category: 'Subscriptions', mode: 'Auto-debit', repeat: 'monthly', notes: 'Music' },
    { id: id(), date: fmtDT(d(5)), amount: '2200', category: 'Groceries', mode: 'UPI', repeat: 'none', notes: '' },
  ];

  // Finance: budget for this month
  const budget = [
    { id: id(), month: monthKey, category: 'Food', planned: '8000' },
    { id: id(), month: monthKey, category: 'Transport', planned: '6000' },
    { id: id(), month: monthKey, category: 'Groceries', planned: '10000' },
    { id: id(), month: monthKey, category: 'Subscriptions', planned: '2000' },
  ];

  // Finance: income (salary)
  const income = [
    { id: id(), date: fmtDT(d(10)), source: 'Salary', amount: '120000' },
  ];

  // Net worth snapshots (latest first)
  const nets = [
    { id: id(), date: fmtDate(d(0)), assets: '2500000', liabilities: '900000' },
    { id: id(), date: fmtDate(d(30)), assets: '2450000', liabilities: '920000' },
  ];

  // Finance: investments, insurance
  const invest = [
    { id: id(), class: 'MF', instrument: 'Nifty 50 Index Fund', amount: '150000', value: '165000', returnPct: '10' },
    { id: id(), class: 'Gold', instrument: 'Sovereign Gold Bond', amount: '50000', value: '54000', returnPct: '8' },
  ];
  const insurance = [
    { id: id(), type: 'Term Life', premium: '12000', renewal: fmtDate(new Date(now.getFullYear(), now.getMonth() + 2, 15)) },
  ];

  // Purchases: goals
  const goals = [
    { id: id(), type: 'Car', name: 'New hatchback', target: '800000', targetDate: fmtDate(new Date(now.getFullYear(), now.getMonth() + 6, 1)), saved: '150000' },
    { id: id(), type: 'Down payment', name: 'Flat down payment', target: '2000000', targetDate: fmtDate(new Date(now.getFullYear(), now.getMonth() + 12, 1)), saved: '300000' },
  ];

  // Utilities: bills, dates, contacts, travel, docs
  const bills = [
    { id: id(), title: 'Electricity', amount: '1800', due: fmtDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5)) },
    { id: id(), title: 'Internet', amount: '999', due: fmtDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 9)) },
    { id: id(), title: 'Mobile', amount: '499', due: fmtDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 12)) },
  ];
  const dates = [
    { id: id(), title: 'Passport renewal', date: fmtDate(new Date(now.getFullYear(), now.getMonth() + 1, 10)), notes: 'Gather docs' },
  ];
  const contacts = [
    { id: id(), name: 'Primary Doctor', phone: '+91-90000-00000', relation: 'Emergency' },
  ];
  const travel = [
    { id: id(), date: fmtDate(d(7)), place: 'Goa', notes: 'Weekend trip' },
  ];
  const docs = [
    { id: id(), title: 'Health Insurance Policy', url: 'https://example.com/policy.pdf', tags: 'insurance,health', reminder: fmtDate(new Date(now.getFullYear(), now.getMonth() + 2, 1)) },
  ];

  // Fitness: gym, cardio, body, food, health
  const gym = [
    { id: id(), date: fmtDT(d(0)), activity: 'Bench press', sets: '4', reps: '8', weight: '60kg', time: '45m', calories: '250' },
    { id: id(), date: fmtDT(d(2)), activity: 'Squats', sets: '5', reps: '5', weight: '80kg', time: '50m', calories: '300' },
  ];
  const cardio = [
    { id: id(), date: fmtDT(d(1)), activity: 'Run', distance: '3km', duration: '20m', calories: '220' },
  ];
  const body = [
    { id: id(), date: fmtDate(d(0)), weight: '72', bmi: '23.5', bodyFat: '18', muscle: '35' },
  ];
  const food = [
    { id: id(), date: fmtDate(d(0)), calories: '2100', protein: '120', carbs: '250', fat: '60', water: '2500' },
  ];
  const health = [
    { id: id(), date: fmtDT(d(0)), sleep: '7.5', medicine: 'Vitamin D', notes: 'Felt good' },
  ];

  // Learning: books, courses, journal, habits
  const books = [
    { id: id(), title: 'Atomic Habits', author: 'James Clear', timeframe: 'Sep 2025', notes: 'Key ideas on systems over goals' },
  ];
  const courses = [
    { id: id(), name: 'React for Beginners', platform: 'Udemy', progress: '45', certificate: '' },
  ];
  const journal = [
    { id: id(), date: fmtDT(d(0)), text: 'Started the tracker app.', tags: 'project,life' },
  ];
  const habits = [
    { id: id(), name: 'Morning walk', frequency: 'Daily', streak: '3', success: '80' },
  ];

  // Seed data only if empty unless force === true
  setIfEmpty('fin:expense', expenses, force);
  setIfEmpty('fin:budget', budget, force);
  setIfEmpty('fin:income', income, force);
  setIfEmpty('fin:net', nets, force);
  setIfEmpty('fin:invest', invest, force);
  setIfEmpty('fin:insurance', insurance, force);
  setIfEmpty('purch:goals', goals, force);
  setIfEmpty('util:bills', bills, force);
  setIfEmpty('util:dates', dates, force);
  setIfEmpty('util:contacts', contacts, force);
  setIfEmpty('util:travel', travel, force);
  setIfEmpty('util:docs', docs, force);
  setIfEmpty('fit:gym', gym, force);
  setIfEmpty('fit:cardio', cardio, force);
  setIfEmpty('fit:body', body, force);
  setIfEmpty('fit:food', food, force);
  setIfEmpty('fit:health', health, force);
  setIfEmpty('learn:books', books, force);
  setIfEmpty('learn:courses', courses, force);
  setIfEmpty('learn:journal', journal, force);
  setIfEmpty('learn:habits', habits, force);

  try { localStorage.setItem('demo:seededAt', new Date().toISOString()); } catch {}
}

