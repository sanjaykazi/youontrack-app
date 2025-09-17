import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { MongoClient } from 'mongodb';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Accept a per-user/device key from the client if you don't want auth yet.
// For production, replace this with proper auth in the future.
const USER_HEADER = process.env.USER_HEADER || 'x-user-id';

// Mongo connection (reused across requests)
const uri = process.env.MONGODB_URI || 'mongodb://mongo:27017';
const dbName = process.env.MONGODB_DB || 'youontrack';
const client = new MongoClient(uri);

async function getDb() {
  if (!client.topology || !client.topology.isConnected()) {
    await client.connect();
  }
  return client.db(dbName);
}

// Mapping from localStorage keys to Mongo collections
const MAPPINGS = [
  { key: 'port:list', coll: 'portfolios' },
  { key: 'port:hold', coll: 'portfolio_holdings' },
  { key: 'fin:expense', coll: 'fin_expense' },
  { key: 'fin:budget', coll: 'fin_budget' },
  { key: 'fin:net', coll: 'fin_net' },
  { key: 'loan:list', coll: 'loans' },
  { key: 'fin:invest', coll: 'fin_invest' },
  { key: 'salary:payroll', coll: 'salary_payroll' },
  { key: 'purch:goals', coll: 'goals' },
  { key: 'youontrack:plan', coll: 'settings_plan' },
];

function requireUserId(req, res, next) {
  const uid = req.header(USER_HEADER);
  if (!uid) return res.status(401).json({ error: `Missing ${USER_HEADER}` });
  (req).uid = uid;
  next();
}

// Push: upsert arrays and single docs keyed by userId + id
app.post('/api/sync/push', requireUserId, async (req, res) => {
  const uid = req.uid;
  const payload = req.body || {};
  const db = await getDb();
  for (const m of MAPPINGS) {
    const val = payload[m.key];
    const col = db.collection(m.coll);
    if (Array.isArray(val)) {
      await col.createIndex({ userId: 1, id: 1 }, { unique: true });
      const ops = val.map((doc) => ({
        updateOne: {
          filter: { userId: uid, id: doc.id || `${Date.now()}-${Math.random().toString(36).slice(2,8)}` },
          update: { $set: { ...doc, userId: uid } },
          upsert: true,
        },
      }));
      if (ops.length) await col.bulkWrite(ops, { ordered: false });
    } else if (val && typeof val === 'object') {
      await col.updateOne({ userId: uid, id: 'current' }, { $set: { ...val, userId: uid, id: 'current' } }, { upsert: true });
    }
  }
  res.json({ ok: true });
});

// Pull: fetch all data for the user
app.get('/api/sync/pull', requireUserId, async (req, res) => {
  const uid = req.uid;
  const out = {};
  const db = await getDb();
  for (const m of MAPPINGS) {
    const col = db.collection(m.coll);
    const docs = await col.find({ userId: uid }).project({ _id: 0 }).toArray();
    // For single-type keys, return the doc without array envelope
    if (m.key === 'youontrack:plan') {
      out[m.key] = docs.find((d) => d.id === 'current') || null;
    } else {
      out[m.key] = docs;
    }
  }
  res.json(out);
});

app.get('/health', async (_req, res) => {
  try {
    const db = await getDb();
    const adminCol = db.collection('health');
    await adminCol.updateOne({ _id: 'ping' }, { $set: { ok: true, t: new Date() } }, { upsert: true });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`API listening on :${port}`));
