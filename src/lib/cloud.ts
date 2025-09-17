import { getFirestore, doc, setDoc, getDoc, getDocs, collection, writeBatch, query, limit } from 'firebase/firestore';
import { getFirebaseApp } from './firebase';
import { getFirebaseAuth } from './firebase';

// Lazily access Firestore so importing this module doesn't throw when Firebase is not configured
function tryGetDb() {
  try {
    const app = getFirebaseApp();
    // Firestore is initialized with persistent local cache in firebase.ts
    const database = getFirestore(app);
    return database;
  } catch {
    return null;
  }
}

function requireUid() {
  const auth = getFirebaseAuth();
  const u = auth.currentUser;
  if (!u) throw new Error('Please sign in to use cloud sync.');
  return u.uid;
}

// LocalStorage key <-> Firestore collection mapping
// Stored under users/{uid}/{collection}/{id}
const mappings: { key: string; coll: string; kind: 'list'|'single' }[] = [
  { key: 'wealth:assets', coll: 'wealth_assets', kind: 'list' },
  { key: 'wealth:liabilities', coll: 'wealth_liabilities', kind: 'list' },
  { key: 'wealth:policies', coll: 'wealth_policies', kind: 'list' },
  { key: 'fin:expense', coll: 'fin_expense', kind: 'list' },
  { key: 'fin:budget', coll: 'fin_budget', kind: 'list' },
  { key: 'fin:net', coll: 'fin_net', kind: 'list' },
  { key: 'loan:list', coll: 'loans', kind: 'list' },
  { key: 'fin:invest', coll: 'fin_invest', kind: 'list' },
  { key: 'salary:payroll', coll: 'salary_payroll', kind: 'list' },
  { key: 'purch:goals', coll: 'goals', kind: 'list' },
  // Portfolios (folders and holdings)
  { key: 'port:list', coll: 'portfolios', kind: 'list' },
  { key: 'port:hold', coll: 'portfolio_holdings', kind: 'list' },
  // Plan is a single object
  { key: 'youontrack:plan', coll: 'settings_plan', kind: 'single' },
];

function readLocal(key: string) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

function writeLocal(key: string, value: any) {
  try { localStorage.setItem(key, JSON.stringify(value ?? null)); } catch {}
}

export async function pushAllToCloud() {
  const db = tryGetDb();
  if (!db) throw new Error('Cloud not available: Firebase not configured');
  const uid = requireUid();
  const batch = writeBatch(db);
  for (const m of mappings) {
    const val = readLocal(m.key);
    if (!val) continue;
    if (m.kind === 'list') {
      const arr = Array.isArray(val) ? val : [];
      for (const item of arr) {
        const id = item.id || `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
        batch.set(doc(db, 'users', uid, m.coll, id), { ...item, id });
      }
    } else {
      // single
      batch.set(doc(db, 'users', uid, m.coll, 'current'), val);
    }
  }
  await batch.commit();
}

export async function hasAnyCloudData() {
  const db = tryGetDb();
  if (!db) return false;
  const uid = requireUid();
  for (const m of mappings) {
    if (m.kind === 'list') {
      const snap = await getDocs(query(collection(db, 'users', uid, m.coll), limit(1)));
      if (!snap.empty) return true;
    } else {
      const s = await getDoc(doc(db, 'users', uid, m.coll, 'current'));
      if (s.exists()) return true;
    }
  }
  return false;
}

export async function pullAllFromCloud() {
  const db = tryGetDb();
  if (!db) throw new Error('Cloud not available: Firebase not configured');
  const uid = requireUid();
  for (const m of mappings) {
    if (m.kind === 'list') {
      const snap = await getDocs(collection(db, 'users', uid, m.coll));
      const arr = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
      if (arr.length) writeLocal(m.key, arr);
    } else {
      const s = await getDoc(doc(db, 'users', uid, m.coll, 'current'));
      if (s.exists()) writeLocal(m.key, s.data());
    }
  }
}

