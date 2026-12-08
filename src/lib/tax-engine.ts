/** Cambodia GDT monthly / annual close worksheet.
 * Sources (confirm on tax.gov.kh — rates can change):
 * - Law on Taxation, Royal Kram NS/RKM/0523/004 (16 May 2023)
 * - Sub-Decree No. 47 (11 Mar 2024) patent tax
 * - Sub-Decree No. 48 (11 Mar 2024) salary thresholds
 * - Sub-Decree No. 49 (11 Mar 2024) VAT
 * - Prakas No. 578 on Tax on Income (effective 1 Jan 2025)
 * - GDT guidance for small taxpayers (1% prepayment, 80% deemed input VAT, rental WHT 10%)
 */

export type Currency = "USD" | "KHR";
export type TaxpayerClass = "small" | "medium" | "large" | "large10b";
export type Sector = "standard" | "insurance" | "resources" | "qip";
export type Activity = "trade" | "service" | "agriculture" | "industry";
export type Entity = "sole" | "company" | "branch" | "qip";
export type Lang = "kh" | "en";
export type ThemeMode = "light" | "dark" | "auto";

export interface Employee {
  id: string;
  name: string;
  resident: boolean;
  gross: number;
  spouse: boolean;
  children: number;
  fringe: number;
}

export interface MonthBooks {
  sales10: number;
  sales0: number;
  salesExempt: number;
  otherTurnover: number;
  purchases10: number;
  importVat: number;
  reverseCharge: number;
  claimReverse: boolean;
  /** null = follow taxpayer class (small → deemed 80%) */
  deemedInput: boolean | null;
  whtService: number;
  whtRoyalty: number;
  whtInterest: number;
  whtRent: number;
  whtNrDividend: number;
  whtNrInterest: number;
  whtNrRoyalty: number;
  whtNrService: number;
  whtNrRent: number;
  otherTax: number;
  employees: Employee[];
  notes: string;
  status: "draft" | "closed";
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  deductible: boolean;
}

export interface Asset {
  id: string;
  name: string;
  assetClass: 1 | 2 | 3 | 4;
  cost: number;
  openingTaxBook: number;
  months: number;
}

export interface YearBooks {
  cogs: number;
  accountingDep: number;
  lossCarry: number;
  otherAdd: number;
  otherDeduct: number;
  /** null → use annual turnover as the premium base */
  insurancePremiums: number | null;
  openingVatCredit: number;
  halfPatent: boolean;
  expenses: Expense[];
  assets: Asset[];
  status: "draft" | "closed";
}

export interface Company {
  nameKh: string;
  nameEn: string;
  tin: string;
  entity: Entity;
  taxpayerClass: TaxpayerClass;
  sector: Sector;
  activity: Activity;
  audited: boolean;
  locations: number;
  currency: Currency;
  /** KHR per 1 USD. GDT monthly rate. */
  rate: number;
  /** Fiscal year end month, 1–12. Cambodia default is December. */
  fyEndMonth: number;
  address: string;
}

export const SALARY_ALLOWANCE = 150_000;
export const MAX_CHILDREN = 4;

export const SALARY_BANDS: { upTo: number; rate: number }[] = [
  { upTo: 1_500_000, rate: 0 },
  { upTo: 2_000_000, rate: 0.05 },
  { upTo: 8_500_000, rate: 0.1 },
  { upTo: 12_500_000, rate: 0.15 },
  { upTo: Number.POSITIVE_INFINITY, rate: 0.2 },
];

export const WHT = {
  service: 0.15,
  royalty: 0.15,
  interest: 0.15,
  rent: 0.1,
  nonResident: 0.14,
} as const;

export const TOI_RATE: Record<Sector, number> = {
  standard: 0.2,
  insurance: 0.05,
  resources: 0.3,
  qip: 0,
};

export const PATENT_KHR: Record<TaxpayerClass, number> = {
  small: 400_000,
  medium: 1_200_000,
  large: 3_000_000,
  large10b: 5_000_000,
};

/** Tax depreciation. Class 1 straight-line on cost; classes 2–4 declining balance. */
export const DEP_RATE: Record<1 | 2 | 3 | 4, number> = {
  1: 0.05,
  2: 0.5,
  3: 0.25,
  4: 0.2,
};

export const EXPENSE_PRESETS = [
  "salary",
  "rent",
  "utilities",
  "supplies",
  "transport",
  "professional",
  "ads",
  "entertainment",
  "fines",
  "donation",
  "other",
] as const;

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function roundMoney(n: number, currency: Currency): number {
  if (!Number.isFinite(n)) return 0;
  if (currency === "KHR") return Math.round(n);
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function toKhr(amount: number, currency: Currency, rate: number): number {
  if (currency === "KHR") return amount;
  return amount * (rate > 0 ? rate : 0);
}

export function fromKhr(khr: number, currency: Currency, rate: number): number {
  if (currency === "KHR") return khr;
  if (!rate) return 0;
  return khr / rate;
}

export function emptyMonth(): MonthBooks {
  return {
    sales10: 0,
    sales0: 0,
    salesExempt: 0,
    otherTurnover: 0,
    purchases10: 0,
    importVat: 0,
    reverseCharge: 0,
    claimReverse: true,
    deemedInput: null,
    whtService: 0,
    whtRoyalty: 0,
    whtInterest: 0,
    whtRent: 0,
    whtNrDividend: 0,
    whtNrInterest: 0,
    whtNrRoyalty: 0,
    whtNrService: 0,
    whtNrRent: 0,
    otherTax: 0,
    employees: [],
    notes: "",
    status: "draft",
  };
}

export function emptyYear(): YearBooks {
  return {
    cogs: 0,
    accountingDep: 0,
    lossCarry: 0,
    otherAdd: 0,
    otherDeduct: 0,
    insurancePremiums: null,
    openingVatCredit: 0,
    halfPatent: false,
    expenses: [],
    assets: [],
    status: "draft",
  };
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function parseKey(key: string): { year: number; month: number } {
  const [y, m] = key.split("-");
  return { year: Number(y), month: Number(m) };
}

/** 12 month keys for the fiscal year that ends in `endYear` / company.fyEndMonth. */
export function fyMonthKeys(endYear: number, fyEndMonth: number): string[] {
  const keys: string[] = [];
  let y = fyEndMonth === 12 ? endYear : endYear - 1;
  let m = fyEndMonth === 12 ? 1 : fyEndMonth + 1;
  for (let i = 0; i < 12; i++) {
    keys.push(monthKey(y, m));
    m += 1;
    if (m === 13) {
      m = 1;
      y += 1;
    }
  }
  return keys;
}

export function fyEndingYear(calendarYear: number, month: number, fyEndMonth: number): number {
  if (fyEndMonth === 12) return calendarYear;
  return month <= fyEndMonth ? calendarYear : calendarYear + 1;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export function lastDay(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export function monthlyDeadlines(year: number, month: number): { manual: DateParts; efile: DateParts } {
  const next = shiftMonth(year, month, 1);
  return {
    manual: { ...next, day: 20 },
    efile: { ...next, day: 25 },
  };
}

export function annualDeadline(endYear: number, fyEndMonth: number): DateParts {
  const due = shiftMonth(endYear, fyEndMonth, 3);
  return { ...due, day: lastDay(due.year, due.month) };
}

export interface FilingCue {
  periodYear: number;
  periodMonth: number;
  manual: DateParts;
  efile: DateParts;
  /** manual date has passed but e-filing date has not */
  manualPassed: boolean;
  overdue: boolean;
}

export function filingCue(today: Date): FilingCue {
  const y = today.getFullYear();
  const m = today.getMonth() + 1;
  const day = today.getDate();
  const period = day <= 25 ? shiftMonth(y, m, -1) : { year: y, month: m };
  const dates = monthlyDeadlines(period.year, period.month);
  const manualPassed = datePassed(today, dates.manual);
  const overdue = datePassed(today, dates.efile);
  return {
    periodYear: period.year,
    periodMonth: period.month,
    manual: dates.manual,
    efile: dates.efile,
    manualPassed: manualPassed && !overdue,
    overdue,
  };
}

function datePassed(today: Date, d: DateParts): boolean {
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const u = Date.UTC(d.year, d.month - 1, d.day);
  return t > u;
}

export function residentSalaryTaxKhr(
  grossKhr: number,
  spouse: boolean,
  children: number,
): { allowance: number; taxable: number; tax: number } {
  const kids = Math.min(MAX_CHILDREN, Math.max(0, Math.floor(children || 0)));
  const allowance = (spouse ? SALARY_ALLOWANCE : 0) + kids * SALARY_ALLOWANCE;
  const taxable = Math.max(0, grossKhr - allowance);
  let tax = 0;
  let prev = 0;
  for (const band of SALARY_BANDS) {
    if (taxable <= prev) break;
    const top = Math.min(taxable, band.upTo);
    tax += (top - prev) * band.rate;
    prev = band.upTo;
  }
  return { allowance, taxable, tax: Math.round(tax) };
}

export interface PayLine {
  id: string;
  name: string;
  resident: boolean;
  grossKhr: number;
  allowanceKhr: number;
  taxableKhr: number;
  taxKhr: number;
  tax: number;
  fringeTax: number;
}

export interface MonthResult {
  key: string;
  entered: boolean;
  turnover: number;
  outputVat: number;
  inputVat: number;
  priorCredit: number;
  vatPayable: number;
  vatCreditOut: number;
  deemed: boolean;
  ptoi: number;
  whtService: number;
  whtRoyalty: number;
  whtInterest: number;
  whtRent: number;
  whtNr: number;
  whtRemit: number;
  whtRelieved: number;
  salaryTax: number;
  fringeTax: number;
  otherTax: number;
  total: number;
  payroll: PayLine[];
  grossPayroll: number;
}

export interface AnnualResult {
  keys: string[];
  months: MonthResult[];
  monthsEntered: number;
  monthsClosed: number;
  turnover: number;
  vatPaid: number;
  vatCreditEnd: number;
  ptoi: number;
  wht: number;
  salaryTax: number;
  fringeTax: number;
  otherTax: number;
  monthlyRemit: number;
  grossPayroll: number;
  cogs: number;
  deductible: number;
  nonDeductible: number;
  accountingDep: number;
  accountingProfit: number;
  taxDep: number;
  otherAdd: number;
  otherDeduct: number;
  beforeLoss: number;
  lossUsed: number;
  currentLoss: number;
  taxableIncome: number;
  toiRate: number;
  toi: number;
  minTax: number;
  mtExempt: boolean;
  taxBeforeCredit: number;
  balance: number;
  patentKhr: number;
  patent: number;
  assetRows: { id: string; name: string; dep: number; closing: number }[];
}

function useDeemed(books: MonthBooks, klass: TaxpayerClass): boolean {
  if (books.deemedInput === true) return true;
  if (books.deemedInput === false) return false;
  return klass === "small";
}

export function computeMonth(
  key: string,
  books: MonthBooks | undefined,
  company: Company,
  priorCredit: number,
): MonthResult {
  const src = books ?? emptyMonth();
  const c = company.currency;
  const entered = !!books;
  const deemed = useDeemed(src, company.taxpayerClass);
  const turnover = src.sales10 + src.sales0 + src.salesExempt + src.otherTurnover;
  const rcVat = roundMoney(src.reverseCharge * 0.1, c);
  const salesVat = roundMoney(src.sales10 * 0.1, c);
  const outputVat = roundMoney(salesVat + rcVat, c);
  let inputRaw = 0;
  if (deemed) {
    inputRaw = roundMoney(salesVat * 0.8, c) + src.importVat;
  } else {
    inputRaw = roundMoney(src.purchases10 * 0.1, c) + src.importVat;
  }
  if (src.claimReverse) inputRaw += rcVat;
  const inputVat = roundMoney(inputRaw, c);
  const credit = roundMoney(Math.max(0, priorCredit), c);
  const available = roundMoney(inputVat + credit, c);
  let vatPayable = 0;
  let vatCreditOut = 0;
  if (outputVat >= available) vatPayable = roundMoney(outputVat - available, c);
  else vatCreditOut = roundMoney(available - outputVat, c);

  const ptoi = roundMoney(turnover * 0.01, c);
  const whtService = roundMoney(src.whtService * WHT.service, c);
  const whtRoyalty = roundMoney(src.whtRoyalty * WHT.royalty, c);
  const whtInterest = roundMoney(src.whtInterest * WHT.interest, c);
  const whtRent = roundMoney(src.whtRent * WHT.rent, c);
  const whtNr = roundMoney(
    (src.whtNrDividend + src.whtNrInterest + src.whtNrRoyalty + src.whtNrService + src.whtNrRent) *
      WHT.nonResident,
    c,
  );
  const small = company.taxpayerClass === "small";
  const whtAll = roundMoney(whtService + whtRoyalty + whtInterest + whtRent + whtNr, c);
  const whtRemit = small ? whtRent : whtAll;
  const whtRelieved = small ? roundMoney(whtAll - whtRent, c) : 0;

  const payroll: PayLine[] = src.employees.map((e) => {
    const grossKhr = toKhr(e.gross, c, company.rate);
    const calc = e.resident
      ? residentSalaryTaxKhr(grossKhr, e.spouse, e.children)
      : { allowance: 0, taxable: Math.round(grossKhr), tax: Math.round(grossKhr * 0.2) };
    return {
      id: e.id,
      name: e.name,
      resident: e.resident,
      grossKhr: Math.round(grossKhr),
      allowanceKhr: calc.allowance,
      taxableKhr: Math.round(calc.taxable),
      taxKhr: calc.tax,
      tax: roundMoney(fromKhr(calc.tax, c, company.rate), c),
      fringeTax: roundMoney(e.fringe * 0.2, c),
    };
  });
  const salaryTax = roundMoney(
    payroll.reduce((s, p) => s + p.tax, 0),
    c,
  );
  const fringeTax = roundMoney(
    payroll.reduce((s, p) => s + p.fringeTax, 0),
    c,
  );
  const grossPayroll = roundMoney(
    src.employees.reduce((s, e) => s + (Number(e.gross) || 0) + (Number(e.fringe) || 0), 0),
    c,
  );
  const otherTax = roundMoney(src.otherTax, c);
  const total = roundMoney(vatPayable + ptoi + whtRemit + salaryTax + fringeTax + otherTax, c);

  return {
    key,
    entered,
    turnover: roundMoney(turnover, c),
    outputVat,
    inputVat,
    priorCredit: credit,
    vatPayable,
    vatCreditOut,
    deemed,
    ptoi,
    whtService,
    whtRoyalty,
    whtInterest,
    whtRent,
    whtNr,
    whtRemit,
    whtRelieved,
    salaryTax,
    fringeTax,
    otherTax,
    total,
    payroll,
    grossPayroll,
  };
}

export function taxDepreciation(asset: Asset, currency: Currency): { dep: number; closing: number } {
  const rate = DEP_RATE[asset.assetClass];
  const book = asset.openingTaxBook > 0 ? asset.openingTaxBook : asset.cost;
  const frac = Math.min(12, Math.max(0, asset.months || 0)) / 12;
  let dep = asset.assetClass === 1 ? asset.cost * rate * frac : book * rate * frac;
  dep = Math.min(Math.max(0, dep), Math.max(0, book));
  dep = roundMoney(dep, currency);
  const closing = roundMoney(Math.max(0, book - dep), currency);
  return { dep, closing };
}

export function computeAnnual(
  endYear: number,
  company: Company,
  months: Record<string, MonthBooks>,
  year: YearBooks,
): AnnualResult {
  const keys = fyMonthKeys(endYear, company.fyEndMonth);
  const c = company.currency;
  let credit = roundMoney(Math.max(0, year.openingVatCredit || 0), c);
  const monthResults: MonthResult[] = [];
  for (const key of keys) {
    const books = months[key];
    const result = computeMonth(key, books, company, credit);
    monthResults.push(result);
    credit = result.vatCreditOut;
  }
  const sum = (f: (m: MonthResult) => number) => roundMoney(monthResults.reduce((s, m) => s + f(m), 0), c);
  const turnover = sum((m) => m.turnover);
  const deductible = roundMoney(
    year.expenses.filter((e) => e.deductible).reduce((s, e) => s + (Number(e.amount) || 0), 0),
    c,
  );
  const nonDeductible = roundMoney(
    year.expenses.filter((e) => !e.deductible).reduce((s, e) => s + (Number(e.amount) || 0), 0),
    c,
  );
  const cogs = roundMoney(year.cogs || 0, c);
  const accountingDep = roundMoney(year.accountingDep || 0, c);
  const accountingProfit = roundMoney(turnover - cogs - deductible - nonDeductible - accountingDep, c);
  const assetRows = year.assets.map((a) => {
    const d = taxDepreciation(a, c);
    return { id: a.id, name: a.name, dep: d.dep, closing: d.closing };
  });
  const taxDep = roundMoney(
    assetRows.reduce((s, a) => s + a.dep, 0),
    c,
  );
  const otherAdd = roundMoney(year.otherAdd || 0, c);
  const otherDeduct = roundMoney(year.otherDeduct || 0, c);
  const beforeLoss = roundMoney(
    accountingProfit + nonDeductible + accountingDep + otherAdd - taxDep - otherDeduct,
    c,
  );
  const lossPool = Math.max(0, year.lossCarry || 0);
  const lossUsed = beforeLoss > 0 ? Math.min(lossPool, beforeLoss) : 0;
  const currentLoss = beforeLoss < 0 ? roundMoney(-beforeLoss, c) : 0;
  const taxableIncome = roundMoney(Math.max(0, beforeLoss - lossUsed), c);
  const toiRate = TOI_RATE[company.sector];
  const premiumBase =
    company.sector === "insurance"
      ? roundMoney(year.insurancePremiums == null ? turnover : year.insurancePremiums, c)
      : taxableIncome;
  const toi =
    company.sector === "insurance"
      ? roundMoney(premiumBase * toiRate, c)
      : roundMoney(taxableIncome * toiRate, c);
  const mtExempt = company.audited;
  const minTax = mtExempt ? 0 : roundMoney(turnover * 0.01, c);
  const ptoi = sum((m) => m.ptoi);
  const taxBeforeCredit = roundMoney(Math.max(toi, minTax), c);
  const balance = roundMoney(taxBeforeCredit - ptoi, c);
  const patentKhr = Math.round(PATENT_KHR[company.taxpayerClass] * Math.max(1, company.locations || 1) * (year.halfPatent ? 0.5 : 1));
  const patent = roundMoney(fromKhr(patentKhr, c, company.rate), c);
  const entered = monthResults.filter((m) => m.entered);
  return {
    keys,
    months: monthResults,
    monthsEntered: entered.length,
    monthsClosed: keys.filter((k) => months[k]?.status === "closed").length,
    turnover,
    vatPaid: sum((m) => m.vatPayable),
    vatCreditEnd: credit,
    ptoi,
    wht: sum((m) => m.whtRemit),
    salaryTax: sum((m) => m.salaryTax),
    fringeTax: sum((m) => m.fringeTax),
    otherTax: sum((m) => m.otherTax),
    monthlyRemit: sum((m) => m.total),
    grossPayroll: sum((m) => m.grossPayroll),
    cogs,
    deductible,
    nonDeductible,
    accountingDep,
    accountingProfit,
    taxDep,
    otherAdd,
    otherDeduct,
    beforeLoss,
    lossUsed: roundMoney(lossUsed, c),
    currentLoss,
    taxableIncome,
    toiRate,
    toi,
    minTax,
    mtExempt,
    taxBeforeCredit,
    balance,
    patentKhr,
    patent,
    assetRows,
  };
}

export interface ClassHint {
  annualisedKhr: number;
  suggested: TaxpayerClass | "below" | null;
  partial: boolean;
}

export function classHint(
  annual: AnnualResult,
  company: Company,
): ClassHint {
  const withTurnover = annual.months.filter((m) => m.entered && m.turnover > 0).length;
  if (withTurnover < 3) return { annualisedKhr: 0, suggested: null, partial: true };
  const annualised = (annual.turnover / withTurnover) * 12;
  const khr = toKhr(annualised, company.currency, company.rate);
  let suggested: TaxpayerClass | "below";
  if (company.entity === "branch" || company.entity === "qip") {
    suggested = khr > 10_000_000_000 ? "large10b" : "large";
  } else if (khr < 250_000_000) {
    suggested = "below";
  } else {
    const smallMax = company.activity === "industry" ? 1_600_000_000 : 1_000_000_000;
    const medMax =
      company.activity === "agriculture" ? 4_000_000_000 : company.activity === "industry" ? 8_000_000_000 : 6_000_000_000;
    if (khr <= smallMax) suggested = company.entity === "sole" ? "small" : "medium";
    else if (khr <= medMax) suggested = "medium";
    else if (khr > 10_000_000_000) suggested = "large10b";
    else suggested = "large";
  }
  return { annualisedKhr: Math.round(khr), suggested, partial: withTurnover < 12 };
}

export function selfCheck(): string[] {
  const errors: string[] = [];
  const eq = (a: number, b: number, msg: string) => {
    if (Math.abs(a - b) > 0.001) errors.push(`${msg}: ${a} != ${b}`);
  };
  eq(residentSalaryTaxKhr(2_000_000, false, 0).tax, 25_000, "salary 2m");
  const mid = residentSalaryTaxKhr(3_000_000, true, 2);
  eq(mid.allowance, 450_000, "allowance");
  eq(mid.tax, 80_000, "salary with allowance");
  eq(residentSalaryTaxKhr(1_200_000, false, 0).tax, 0, "under threshold");

  const company: Company = {
    nameKh: "",
    nameEn: "",
    tin: "",
    entity: "company",
    taxpayerClass: "medium",
    sector: "standard",
    activity: "service",
    audited: false,
    locations: 1,
    currency: "USD",
    rate: 4000,
    fyEndMonth: 12,
    address: "",
  };
  const m = emptyMonth();
  m.sales10 = 10_000;
  m.purchases10 = 4_000;
  m.whtRent = 1_000;
  const r = computeMonth("2026-01", m, company, 0);
  eq(r.outputVat, 1000, "output vat");
  eq(r.inputVat, 400, "input vat");
  eq(r.vatPayable, 600, "vat due");
  eq(r.ptoi, 100, "ptoi");
  eq(r.whtRent, 100, "rent wht");

  const small = { ...company, taxpayerClass: "small" as const };
  const rs = computeMonth("2026-01", m, small, 0);
  eq(rs.outputVat, 1000, "small output");
  eq(rs.inputVat, 800, "deemed input");
  eq(rs.vatPayable, 200, "small vat");
  eq(rs.whtRemit, 100, "small only rent");

  const y = emptyYear();
  y.cogs = 50_000;
  y.expenses = [
    { id: "a", category: "other", amount: 30_000, deductible: true },
    { id: "b", category: "fines", amount: 2_000, deductible: false },
  ];
  y.accountingDep = 5_000;
  y.assets = [{ id: "z", name: "fit-out", assetClass: 1, cost: 80_000, openingTaxBook: 80_000, months: 12 }];
  const months: Record<string, MonthBooks> = {};
  for (let i = 1; i <= 12; i++) {
    const b = emptyMonth();
    b.sales10 = 10_000;
    b.status = "closed";
    months[monthKey(2026, i)] = b;
  }
  const ann = computeAnnual(2026, company, months, y);
  eq(ann.turnover, 120_000, "turnover");
  eq(ann.accountingProfit, 33_000, "acct profit");
  eq(ann.taxDep, 4_000, "tax dep 5%");
  eq(ann.taxableIncome, 36_000, "taxable");
  eq(ann.toi, 7_200, "toi");
  eq(ann.minTax, 1_200, "mt");
  eq(ann.ptoi, 1_200, "ptoi year");
  eq(ann.balance, 6_000, "balance");
  eq(ann.patentKhr, 1_200_000, "patent");

  const lossYear = { ...y, cogs: 200_000, assets: [], accountingDep: 0, expenses: [] };
  const loss = computeAnnual(2026, company, months, lossYear);
  eq(loss.toi, 0, "loss toi");
  eq(loss.minTax, 1_200, "loss mt");
  eq(loss.balance, 0, "loss balance covered by ptoi");
  const audited = computeAnnual(2026, { ...company, audited: true }, months, lossYear);
  eq(audited.minTax, 0, "audit exempt mt");
  eq(audited.balance, -1_200, "overpaid ptoi");
  return errors;
}
