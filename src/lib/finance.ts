export type FinanceInput = {
  grossIncomeMonthly: number; // optional; used for DTI if provided
  netIncomeMonthly: number; // take-home pay
  essentialExpensesMonthly: number; // needs
  discretionaryExpensesMonthly: number; // wants
  debtPaymentsMonthly: number; // EMIs / loan minimums
  liquidSavings: number; // cash available for emergency fund
  targetEmergencyFundMonths: number; // e.g., 6
  targetSavingsRatePct: number; // e.g., 20
};

export type FinanceComputed = {
  totalExpensesMonthly: number; // essentials + discretionary
  totalOutflowMonthly: number; // totalExpenses + debt
  savingsMonthly: number; // net - outflow
  savingsRate: number; // savings / net
  expenseRatio: number; // expenses / net
  dtiGross: number | null; // debt / gross
  dtiNet: number; // debt / net (fallback view)
  emergencyFundMonthsCovered: number; // liquidSavings / expenses
  emergencyFundGap: number; // max(0, targetMonths*expenses - liquidSavings)
  monthlyTopUpForEmergencyFundIn12M: number; // gap / 12
  fiftyThirtyTwenty: {
    needsPct: number; // essentials / net
    wantsPct: number; // discretionary / net
    savingsPct: number; // savings / net
  };
};

export function clampNum(n: number) {
  return Number.isFinite(n) ? n : 0;
}

export function percent(n: number) {
  return clampNum(n) * 100;
}

export function safeDiv(n: number, d: number) {
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return 0;
  return n / d;
}

export function computeFinance(input: FinanceInput): FinanceComputed {
  const gross = Math.max(0, input.grossIncomeMonthly || 0);
  const net = Math.max(0, input.netIncomeMonthly || 0);
  const essentials = Math.max(0, input.essentialExpensesMonthly || 0);
  const discretionary = Math.max(0, input.discretionaryExpensesMonthly || 0);
  const debts = Math.max(0, input.debtPaymentsMonthly || 0);
  const cash = Math.max(0, input.liquidSavings || 0);
  const targetMonths = Math.max(0, input.targetEmergencyFundMonths || 0);

  const totalExpensesMonthly = essentials + discretionary;
  const totalOutflowMonthly = totalExpensesMonthly + debts;
  const savingsMonthly = net - totalOutflowMonthly;

  const savingsRate = safeDiv(savingsMonthly, net);
  const expenseRatio = safeDiv(totalExpensesMonthly, net);
  const dtiGross = gross > 0 ? safeDiv(debts, gross) : null;
  const dtiNet = safeDiv(debts, net);

  const monthlyLivingForEF = totalExpensesMonthly; // EF based on living expenses
  const emergencyFundMonthsCovered = safeDiv(cash, monthlyLivingForEF);
  const emergencyFundTarget = targetMonths * monthlyLivingForEF;
  const emergencyFundGap = Math.max(0, emergencyFundTarget - cash);
  const monthlyTopUpForEmergencyFundIn12M = emergencyFundGap / 12;

  const needsPct = safeDiv(essentials, net);
  const wantsPct = safeDiv(discretionary, net);
  const savingsPct = safeDiv(Math.max(0, savingsMonthly), net);

  return {
    totalExpensesMonthly,
    totalOutflowMonthly,
    savingsMonthly,
    savingsRate,
    expenseRatio,
    dtiGross,
    dtiNet,
    emergencyFundMonthsCovered,
    emergencyFundGap,
    monthlyTopUpForEmergencyFundIn12M,
    fiftyThirtyTwenty: {
      needsPct,
      wantsPct,
      savingsPct,
    },
  };
}

export function formatNumber(n: number) {
  const formatter = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  });
  return formatter.format(Math.round(n));
}

export function formatCurrency(n: number) {
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });
  try {
    return formatter.format(n);
  } catch {
    return formatNumber(n);
  }
}

// Short Indian number format using L/Cr suffixes
export function formatINRShort(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1e7) {
    return `${(n / 1e7).toFixed(1)}Cr`;
  }
  if (abs >= 1e5) {
    return `${(n / 1e5).toFixed(1)}L`;
  }
  return formatNumber(n);
}
