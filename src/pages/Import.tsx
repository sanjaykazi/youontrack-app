import React from 'react';
import Papa from 'papaparse';
import { pdfjs } from 'react-pdf';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
// Import version to cache-bust worker URL and avoid stale worker mismatch
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import pdfjsPkg from 'pdfjs-dist/package.json';
import { formatCurrency } from '../lib/finance';

{
  const version = (pdfjsPkg as any)?.version || 'v';
  const u = new URL(pdfWorker as unknown as string, window.location.origin);
  u.searchParams.set('v', version);
  pdfjs.GlobalWorkerOptions.workerSrc = u.toString();
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

type Txn = { date: string; description: string; amount: number; category?: string };

function autoCategorize(desc: string): string {
  const d = desc.toLowerCase();
  if (/(swiggy|zomato|uber eats|foodpanda|restaurant|cafe)/.test(d)) return 'Food';
  if (/(uber|ola|cab|fuel|petrol|diesel|metro|bus|train)/.test(d)) return 'Transport';
  if (/(netflix|spotify|prime|disney|hotstar)/.test(d)) return 'Subscriptions';
  if (/(electric|power|water|gas|dth|broadband|internet)/.test(d)) return 'Utilities';
  if (/(medical|pharmacy|hospital|clinic|health)/.test(d)) return 'Health';
  if (/(amazon|flipkart|myntra|shopping)/.test(d)) return 'Shopping';
  if (/(rent|emi|loan|mortgage)/.test(d)) return 'Housing/EMI';
  return 'Other';
}

async function extractPdfText(file: File, password?: string): Promise<string> {
  const arrayBuff = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuff, password }).promise;
  let out = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((it: any) => it.str).join(' ');
    out += '\n' + text;
  }
  return out;
}

function parseCsv(content: string): Txn[] {
  const parsed = Papa.parse<any>(content, { header: true, skipEmptyLines: true });
  const rows = parsed.data as any[];
  // Try common column names
  const candidates = {
    date: ['date', 'txn date', 'transaction date', 'value date'],
    description: ['description', 'narration', 'details', 'merchant'],
    amount: ['amount', 'debit', 'credit', 'amount (inr)'],
  };
  function pick(obj: any, names: string[]) {
    for (const n of names) {
      const key = Object.keys(obj).find(k => k.toLowerCase().trim() === n);
      if (key) return obj[key];
    }
    return undefined;
  }
  const txns: Txn[] = [];
  for (const r of rows) {
    const rawDate = pick(r, candidates.date);
    const rawDesc = pick(r, candidates.description) ?? '';
    let rawAmount = pick(r, candidates.amount);
    if (rawAmount == null) continue;
    const amt = parseFloat(String(rawAmount).replace(/[,]/g, ''));
    if (!isFinite(amt)) continue;
    const date = typeof rawDate === 'string' ? rawDate : '';
    txns.push({ date, description: String(rawDesc), amount: amt, category: autoCategorize(String(rawDesc)) });
  }
  return txns;
}

function parsePdfTextIntoTxns(text: string): Txn[] {
  // Normalize whitespace, keep content as one big string to allow date-based splitting
  const cleaned = text.replace(/[\t\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim();

  // Date token recognizer
  const dateToken = /(\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b|\b\d{4}[\/-]\d{2}[\/-]\d{2}\b)/;
  // Split on date tokens while preserving them
  const parts = cleaned.split(dateToken);
  const txns: Txn[] = [];

  // Tail amount recognizer with optional CR/DR
  const tailAmount = /(₹?\s*-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)\s*(CR|DR)?\s*$/i;

  for (let i = 1; i < parts.length; i += 2) {
    const date = (parts[i] || '').trim();
    let rest = (parts[i + 1] || '').trim();
    if (!date) continue;

    // Skip if the chunk is obviously boilerplate
    const skip = /STATEMENT\s+SUMMARY|TERMS AND CONDITIONS|SAFE BANKING|OFFERS|www\.|http(s?):\/\//i;
    if (skip.test(rest)) continue;

    // Try to find an amount at the end of the chunk
    const aMatch = rest.match(tailAmount);
    if (!aMatch) continue;
    const amountStr = aMatch[1].replace(/₹|\s/g, '');
    const crdr = (aMatch[2] || '').toUpperCase();
    let amount = parseFloat(amountStr.replace(/,/g, ''));
    if (!isFinite(amount)) continue;
    if (crdr === 'CR') amount = -Math.abs(amount);

    // Description is the chunk minus the amount tail
    let desc = rest.replace(aMatch[0], ' ').replace(/\s{2,}/g, ' ').trim();

    // Trim very long descriptions
    if (desc.length > 180) {
      // Try to keep first merchant-like words
      desc = desc.slice(0, 180).trim();
    }

    // Remove obvious serial numbers at start
    desc = desc.replace(/^\d{5,}\s+/, '');

    // Basic sanity: require at least a couple of letters in description
    if (!/[A-Za-z]/.test(desc)) continue;

    txns.push({ date, description: desc || '—', amount, category: autoCategorize(desc) });
  }

  return txns;
}

function groupByCategory(txns: Txn[]) {
  const by: Record<string, number> = {};
  for (const t of txns) {
    const cat = t.category || 'Other';
    const amt = t.amount || 0;
    by[cat] = (by[cat] || 0) + amt;
  }
  return by;
}

function Progress({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-2 w-full rounded-full bg-gray-200">
      <div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Category({ name }: { name: string }) {
  const color = {
    Food: 'bg-amber-100 text-amber-800',
    Transport: 'bg-blue-100 text-blue-800',
    Utilities: 'bg-cyan-100 text-cyan-800',
    Health: 'bg-rose-100 text-rose-800',
    Shopping: 'bg-fuchsia-100 text-fuchsia-800',
    'Housing/EMI': 'bg-teal-100 text-teal-800',
    Subscriptions: 'bg-purple-100 text-purple-800',
    Other: 'bg-gray-100 text-gray-700',
  } as Record<string, string>;
  const cls = color[name] || color.Other;
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${cls}`}>{name}</span>;
}

export default function Import() {
  const [txns, setTxns] = React.useState<Txn[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  // PDF password handling
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [pdfPassword, setPdfPassword] = React.useState('');
  const [pdfNeedPassword, setPdfNeedPassword] = React.useState(false);
  const [pdfWrongPassword, setPdfWrongPassword] = React.useState(false);

  function isPasswordError(err: any) {
    const name = err?.name || '';
    const msg = String(err?.message || '').toLowerCase();
    // pdf.js throws PasswordException with codes for need/incorrect
    return name === 'PasswordException' || msg.includes('password');
  }

  const [parsing, setParsing] = React.useState(false);

  async function tryParsePdf(file: File, password?: string) {
    setParsing(true);
    try {
      const text = await extractPdfText(file, password);
      const rows = parsePdfTextIntoTxns(text);
      setTxns(rows);
    } finally {
      setParsing(false);
    }
  }

  async function onFile(file: File) {
    setError(null);
    setSelectedFile(file);
    setPdfNeedPassword(false);
    setPdfWrongPassword(false);
    try {
      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        const rows = parseCsv(text);
        setTxns(rows);
      } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        try {
          await tryParsePdf(file, pdfPassword || undefined);
        } catch (e: any) {
          if (isPasswordError(e)) {
            setPdfNeedPassword(true);
            // Incorrect password vs need password
            const code = e?.code; // pdf.js codes: 1 = NEED_PASSWORD, 2 = INCORRECT_PASSWORD
            setPdfWrongPassword(code === 2 || /incorrect/.test(String(e?.message || '').toLowerCase()));
            return;
          }
          throw e;
        }
      } else {
        setError('Unsupported file type. Please upload a CSV or PDF.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to parse file.');
    }
  }

  async function onUnlock() {
    if (!selectedFile) return;
    setError(null);
    setPdfWrongPassword(false);
    try {
      await tryParsePdf(selectedFile, pdfPassword || undefined);
      setPdfNeedPassword(false);
      setPdfPassword('');
    } catch (e: any) {
      if (isPasswordError(e)) {
        setPdfWrongPassword(true);
      } else {
        setPdfNeedPassword(false);
        setError(e?.message || 'Failed to parse file.');
      }
    }
  }

  const cat = groupByCategory(txns);
  const total = txns.reduce((s, t) => s + (t.amount || 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Import Statements (CSV/PDF)</h1>
      <p className="text-gray-600">Upload your bank or credit card statement as CSV or PDF. We’ll parse, categorize, and visualize the data locally in your browser.</p>

      <Section title="Upload">
        <input type="file" accept=".csv,application/pdf" onChange={(e)=> { const f = e.target.files?.[0]; if (f) onFile(f); }} />
        {pdfNeedPassword && (
          <div className="mt-3 flex flex-col sm:flex-row items-start gap-2">
            <label className="text-sm text-gray-700">
              PDF password
              <input
                type="password"
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={pdfPassword}
                onChange={(e)=> setPdfPassword(e.target.value)}
                placeholder="Enter PDF password"
              />
            </label>
            <button onClick={onUnlock} className="self-end sm:self-auto rounded-md bg-black px-3 py-2 text-white">Unlock</button>
            {pdfWrongPassword ? <div className="text-sm text-red-600">Incorrect password</div> : null}
          </div>
        )}
        {error ? <div className="text-sm text-red-600">{error}</div> : null}
      </Section>

      {parsing && (
        <Section title="Parsing">
          <div className="text-sm text-gray-600">Extracting and analyzing your statement…</div>
        </Section>
      )}

      {!parsing && selectedFile && txns.length === 0 && (
        <Section title="No transactions found">
          <div className="text-sm text-gray-600">
            We couldn’t detect transactions in this file. Try exporting CSV from your bank portal,
            or share a redacted sample so we can add a tailored parser.
          </div>
        </Section>
      )}

      {txns.length > 0 && (
        <>
          <Section title="Summary">
            <div className="text-sm text-gray-700">Total: <span className="tabular-nums font-medium">{formatCurrency(total)}</span></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(cat).map(([k,v]) => {
                const pct = total ? (v/total)*100 : 0;
                return (
                  <div key={k} className="border rounded-md p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span>{k}</span>
                      <span className="tabular-nums">{formatCurrency(v)} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="mt-2"><Progress value={pct} /></div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title="Transactions">
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-fixed">
                <colgroup>
                  <col className="w-32" />
                  <col />
                  <col className="w-32" />
                  <col className="w-40" />
                </colgroup>
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Description</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {txns.map((t, i) => {
                    const short = t.description.length > 90 ? t.description.slice(0, 90) + '…' : t.description;
                    const isCredit = t.amount < 0;
                    return (
                      <tr key={i} className="border-t align-top">
                        <td className="py-2 pr-4 whitespace-nowrap">{t.date || '—'}</td>
                        <td className="py-2 pr-4"><span title={t.description} className="block">{short}</span></td>
                        <td className={`py-2 pr-4 tabular-nums text-right ${isCredit ? 'text-green-600' : ''}`}>{formatCurrency(Math.abs(t.amount))}{isCredit ? ' CR' : ''}</td>
                        <td className="py-2 pr-4"><Category name={t.category || 'Other'} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

