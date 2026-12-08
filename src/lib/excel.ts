import { emptyMonth, emptyYear, uid, type Asset, type Expense, type MonthBooks } from "@/lib/tax-engine";
import type { AppState } from "@/lib/sample";

const MONTH_TYPES = [
  "sale_10",
  "sale_0",
  "sale_exempt",
  "other_turnover",
  "purchase_10",
  "import_vat",
  "reverse_charge",
  "wht_service",
  "wht_royalty",
  "wht_interest",
  "wht_rent",
  "wht_nr_dividend",
  "wht_nr_interest",
  "wht_nr_royalty",
  "wht_nr_service",
  "wht_nr_rent",
  "other_tax",
] as const;

type MonthType = (typeof MONTH_TYPES)[number];

const TYPE_FIELD: Record<MonthType, keyof MonthBooks> = {
  sale_10: "sales10",
  sale_0: "sales0",
  sale_exempt: "salesExempt",
  other_turnover: "otherTurnover",
  purchase_10: "purchases10",
  import_vat: "importVat",
  reverse_charge: "reverseCharge",
  wht_service: "whtService",
  wht_royalty: "whtRoyalty",
  wht_interest: "whtInterest",
  wht_rent: "whtRent",
  wht_nr_dividend: "whtNrDividend",
  wht_nr_interest: "whtNrInterest",
  wht_nr_royalty: "whtNrRoyalty",
  wht_nr_service: "whtNrService",
  wht_nr_rent: "whtNrRent",
  other_tax: "otherTax",
};

export interface ParsedImport {
  months: Record<string, MonthBooks>;
  monthKeys: string[];
  rows: number;
  staff: number;
  expenses: Record<string, Expense[]>;
  assets: Record<string, Asset[]>;
  expenseRows: number;
  assetRows: number;
  touched: Set<string>;
}

function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const s = String(v ?? "")
    .replace(/[, ៛$]/g, "")
    .trim();
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function yn(v: unknown, fallback: boolean): boolean {
  const s = String(v ?? "")
    .trim()
    .toLowerCase();
  if (["y", "yes", "1", "true", "បាទ", "ចាស"].includes(s)) return true;
  if (["n", "no", "0", "false", "ទេ"].includes(s)) return false;
  return fallback;
}

async function xlsx() {
  return import("xlsx");
}

function rowsOf(XLSX: Awaited<ReturnType<typeof xlsx>>, wb: import("xlsx").WorkBook, name: string) {
  const found = wb.SheetNames.find((n) => n.toLowerCase() === name.toLowerCase());
  if (!found) return [] as Record<string, unknown>[];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[found], { defval: "", raw: true });
}

function isHeaderEcho(row: Record<string, unknown>): boolean {
  const type = String(row.type ?? row.Type ?? row.month ?? row.Month ?? "").toLowerCase();
  return type === "type" || type === "ប្រភេទ" || type === "month" || type === "yyyy-mm";
}

export async function parseWorkbook(buf: ArrayBuffer): Promise<ParsedImport> {
  const XLSX = await xlsx();
  const wb = XLSX.read(buf, { type: "array" });
  const touched = new Set<string>();
  const months: Record<string, MonthBooks> = {};
  let count = 0;
  for (const row of rowsOf(XLSX, wb, "Monthly")) {
    if (isHeaderEcho(row)) continue;
    const key = String(row.month ?? row.Month ?? "").trim();
    if (!/^\d{4}-\d{2}$/.test(key)) continue;
    const type = String(row.type ?? row.Type ?? "")
      .trim()
      .toLowerCase() as MonthType;
    const field = TYPE_FIELD[type];
    if (!field) continue;
    const books = months[key] ?? emptyMonth();
    const current = books[field];
    if (typeof current === "number") (books[field] as number) = current + num(row.amount ?? row.Amount);
    months[key] = books;
    touched.add(`${key}:${field}`);
    count += 1;
  }
  let staff = 0;
  const byMonthStaff: Record<string, MonthBooks["employees"]> = {};
  for (const row of rowsOf(XLSX, wb, "Payroll")) {
    if (isHeaderEcho(row)) continue;
    const key = String(row.month ?? row.Month ?? "").trim();
    if (!/^\d{4}-\d{2}$/.test(key)) continue;
    const name = String(row.name ?? row.Name ?? "").trim();
    if (!name || name.toLowerCase() === "name") continue;
    const list = byMonthStaff[key] ?? [];
    list.push({
      id: uid(),
      name,
      resident: yn(row.resident ?? row.Resident, true),
      gross: num(row.gross ?? row.Gross),
      spouse: yn(row.spouse ?? row.Spouse, false),
      children: Math.min(4, Math.max(0, Math.round(num(row.children ?? row.Children)))),
      fringe: num(row.fringe ?? row.Fringe),
    });
    byMonthStaff[key] = list;
    staff += 1;
  }
  for (const [key, employees] of Object.entries(byMonthStaff)) {
    const books = months[key] ?? emptyMonth();
    books.employees = employees;
    months[key] = books;
  }
  const expenses: Record<string, Expense[]> = {};
  let expenseRows = 0;
  for (const row of rowsOf(XLSX, wb, "Expenses")) {
    const year = String(row.year ?? row.Year ?? "").trim();
    if (!/^\d{4}$/.test(year)) continue;
    const category = String(row.category ?? row.Category ?? "other").trim() || "other";
    if (category.toLowerCase() === "category" || category.includes("|")) continue;
    const list = expenses[year] ?? [];
    list.push({
      id: uid(),
      category,
      amount: num(row.amount ?? row.Amount),
      deductible: yn(row.deductible ?? row.Deductible, category !== "entertainment" && category !== "fines"),
    });
    expenses[year] = list;
    expenseRows += 1;
  }
  const assets: Record<string, Asset[]> = {};
  let assetRows = 0;
  for (const row of rowsOf(XLSX, wb, "Assets")) {
    const year = String(row.year ?? row.Year ?? "").trim();
    if (!/^\d{4}$/.test(year)) continue;
    const name = String(row.name ?? row.Name ?? "").trim();
    if (!name || name.toLowerCase() === "name") continue;
    const klass = Math.round(num(row.class ?? row.Class ?? row.asset_class));
    const assetClass = (klass >= 1 && klass <= 4 ? klass : 4) as 1 | 2 | 3 | 4;
    const list = assets[year] ?? [];
    list.push({
      id: uid(),
      name,
      assetClass,
      cost: num(row.cost ?? row.Cost),
      openingTaxBook: num(row.opening_tax_book ?? row.opening ?? row.Opening),
      months: Math.min(12, Math.max(0, Math.round(num(row.months ?? row.Months) || 12))),
    });
    assets[year] = list;
    assetRows += 1;
  }
  return {
    months,
    monthKeys: Object.keys(months).sort(),
    rows: count,
    staff,
    expenses,
    assets,
    expenseRows,
    assetRows,
    touched,
  };
}

export function applyImport(
  state: AppState,
  parsed: ParsedImport,
  overwriteClosed: boolean,
): { next: AppState; skipped: string[] } {
  const months = { ...state.months };
  const skipped: string[] = [];
  for (const [key, incoming] of Object.entries(parsed.months)) {
    const existing = months[key];
    if (existing?.status === "closed" && !overwriteClosed) {
      skipped.push(key);
      continue;
    }
    const base = existing?.status === "closed" ? emptyMonth() : { ...(existing ?? emptyMonth()) };
    (Object.keys(TYPE_FIELD) as MonthType[]).forEach((type) => {
      const field = TYPE_FIELD[type];
      if (parsed.touched.has(`${key}:${field}`)) (base[field] as number) = incoming[field] as number;
    });
    if (incoming.employees.length) base.employees = incoming.employees;
    base.status = "draft";
    base.notes = existing?.notes ?? "";
    months[key] = base;
  }
  const years = { ...state.years };
  const yearKeys = new Set([...Object.keys(parsed.expenses), ...Object.keys(parsed.assets)]);
  for (const y of yearKeys) {
    const cur = years[y] ?? emptyYear();
    if (cur.status === "closed" && !overwriteClosed) {
      skipped.push(y);
      continue;
    }
    years[y] = {
      ...cur,
      status: "draft",
      expenses: parsed.expenses[y] ?? cur.expenses,
      assets: parsed.assets[y] ?? cur.assets,
    };
  }
  return { next: { ...state, months, years, sample: false }, skipped };
}

function download(filename: string, data: ArrayBuffer | Uint8Array, mime: string) {
  const blob = new Blob([data as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadTemplate() {
  const XLSX = await xlsx();
  const wb = XLSX.utils.book_new();
  const readme = [
    ["បិទបញ្ជី · Close Ledger — Excel template"],
    ["Amounts are exclusive of VAT, in the currency set on the Enterprise screen."],
    ["ទឹកប្រាក់មិនគិតអតប តាមរូបិយប័ណ្ណក្នុងទំព័រសហគ្រាស។"],
    ["Monthly types:", MONTH_TYPES.join(", ")],
    ["Resident / Spouse / Deductible: Y or N"],
    ["Do not rename the header row (row 1). Row 2 is a label and is ignored."],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(readme), "ReadMe");
  const monthly = [
    ["month", "type", "description", "amount"],
    ["YYYY-MM", "see ReadMe", "បរិយាយ", "number"],
    ["2026-10", "sale_10", "Cafe sales", 9000],
    ["2026-10", "purchase_10", "Coffee and milk", 3000],
    ["2026-10", "wht_rent", "Shop rent", 650],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(monthly), "Monthly");
  const payroll = [
    ["month", "name", "resident", "gross", "spouse", "children", "fringe"],
    ["YYYY-MM", "name", "Y/N", "number", "Y/N", "0-4", "number"],
    ["2026-10", "Sokha", "Y", 900, "Y", 2, 0],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(payroll), "Payroll");
  const expenses = [
    ["year", "category", "amount", "deductible"],
    ["YYYY", "salary rent utilities supplies transport professional ads entertainment fines donation other", "number", "Y/N"],
    ["2026", "rent", 7800, "Y"],
    ["2026", "entertainment", 200, "N"],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(expenses), "Expenses");
  const assets = [
    ["year", "name", "class", "cost", "opening_tax_book", "months"],
    ["YYYY", "name", "1-4", "number", "number", "1-12"],
    ["2026", "Shop fit-out", 1, 10000, 10000, 12],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(assets), "Assets");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as Uint8Array;
  download("banchi-template.xlsx", out, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

export async function exportWorksheet(
  state: AppState,
  year: number,
  lines: {
    month: string;
    turnover: number;
    vat: number;
    ptoi: number;
    wht: number;
    salary: number;
    fringe: number;
    other: number;
    total: number;
    status: string;
  }[],
  annualRows: [string, number | string][],
) {
  const XLSX = await xlsx();
  const wb = XLSX.utils.book_new();
  const head = [
    ["Enterprise", state.company.nameEn || state.company.nameKh],
    ["TIN", state.company.tin],
    ["Currency", state.company.currency],
    ["KHR per USD", state.company.rate],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(head), "Enterprise");
  const monthly = [
    ["month", "turnover_ex_vat", "vat", "prepayment", "withholding", "salary_tax", "fringe_tax", "other", "total", "status"],
    ...lines.map((l) => [l.month, l.turnover, l.vat, l.ptoi, l.wht, l.salary, l.fringe, l.other, l.total, l.status]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(monthly), "MonthlyResult");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["line", "amount"], ...annualRows]), "AnnualResult");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as Uint8Array;
  download(`banchi-${year}.xlsx`, out, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

export function downloadBackup(state: AppState) {
  const json = JSON.stringify(state, null, 2);
  download(`banchi-backup-${state.viewYear}.json`, new TextEncoder().encode(json), "application/json");
}

export function readBackup(text: string): AppState | null {
  try {
    const raw = JSON.parse(text) as AppState;
    if (!raw || typeof raw !== "object" || !raw.company || !raw.months) return null;
    return raw;
  } catch {
    return null;
  }
}
