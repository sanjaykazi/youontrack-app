import { clampNum, safeDiv } from './finance';

export function annualToMonthlyRate(annualPct: number) {
  const r = (annualPct || 0) / 100;
  // Convert effective annual rate to effective monthly
  return Math.pow(1 + r, 1 / 12) - 1;
}

export function realAnnualReturn(annualPct: number, inflationPct: number | null | undefined) {
  const r = (annualPct || 0) / 100;
  const i = (inflationPct || 0) / 100;
  const real = (1 + r) / (1 + i) - 1;
  return real * 100;
}

// Compute monthly SIP amount to reach target corpus (FV) after N years at expected annual return.
export function computeSipMonthly({
  targetCorpus,
  years,
  expectedAnnualReturnPct,
  adjustForInflation = false,
  inflationPct = 0,
  annuityDue = false, // if contributions at the beginning of the month
}: {
  targetCorpus: number;
  years: number;
  expectedAnnualReturnPct: number;
  adjustForInflation?: boolean;
  inflationPct?: number;
  annuityDue?: boolean;
}) {
  const annualReturn = adjustForInflation
    ? realAnnualReturn(expectedAnnualReturnPct, inflationPct)
    : expectedAnnualReturnPct;

  const r = annualToMonthlyRate(annualReturn);
  const n = Math.max(0, Math.round((years || 0) * 12));
  const FV = Math.max(0, targetCorpus || 0);

  if (n === 0) {
    return { monthly: FV, totalInvested: FV, expectedGains: 0 };
  }

  const growth = Math.pow(1 + r, n) - 1;
  const denom = r === 0 ? n : growth / r; // ordinary annuity factor
  const factor = annuityDue ? (1 + r) : 1; // adjust if contributions at the start
  const monthly = factor * (denom === 0 ? FV : FV / denom);

  const totalInvested = monthly * n;
  const expectedGains = Math.max(0, FV - totalInvested);

  return {
    monthly,
    totalInvested,
    expectedGains,
  };
}

