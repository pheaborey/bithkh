import {
  emptyMonth,
  emptyYear,
  monthKey,
  uid,
  type Company,
  type Employee,
  type Lang,
  type MonthBooks,
  type ThemeMode,
  type YearBooks,
} from "@/lib/tax-engine";

export interface AppState {
  v: 1;
  company: Company;
  months: Record<string, MonthBooks>;
  years: Record<string, YearBooks>;
  lang: Lang;
  theme: ThemeMode;
  sample: boolean;
  /** Fiscal year the screens are showing (the year the FY ends). */
  viewYear: number;
}

export function blankCompany(): Company {
  return {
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
    rate: 4100,
    fyEndMonth: 12,
    address: "",
  };
}

export function blankState(): AppState {
  return {
    v: 1,
    company: blankCompany(),
    months: {},
    years: {},
    lang: "kh",
    theme: "auto",
    sample: false,
    viewYear: new Date().getFullYear(),
  };
}

function staff(): Employee[] {
  const rows: Array<Omit<Employee, "id">> = [
    { name: "សុខា · Sokha", resident: true, gross: 920, spouse: true, children: 2, fringe: 40 },
    { name: "ដារា · Dara", resident: true, gross: 420, spouse: true, children: 0, fringe: 0 },
    { name: "វិរៈ · Vireak", resident: true, gross: 310, spouse: false, children: 0, fringe: 0 },
  ];
  return rows.map((r) => ({ ...r, id: uid() }));
}

export function makeSample(today = new Date()): AppState {
  const year = today.getFullYear();
  const company: Company = {
    nameKh: "ហាងកាហ្វេមេគង្គ ឯ.ក",
    nameEn: "Mekong Coffee Co., Ltd.",
    tin: "K001-901234567",
    entity: "company",
    taxpayerClass: "medium",
    sector: "standard",
    activity: "service",
    audited: false,
    locations: 1,
    currency: "USD",
    rate: 4100,
    fyEndMonth: 12,
    address: "ផ្ទះលេខ ១២ ផ្លូវ ២៤០ ខណ្ឌចំការមន រាជធានីភ្នំពេញ",
  };
  const months: Record<string, MonthBooks> = {};
  for (let m = 1; m <= 10; m++) {
    const bump = 1 + (m - 1) * 0.02;
    const books = emptyMonth();
    books.sales10 = Math.round(8400 * bump);
    books.sales0 = m % 4 === 0 ? 350 : 0;
    books.purchases10 = Math.round(2900 * bump);
    books.importVat = m === 3 ? 180 : 0;
    books.whtRent = 650;
    books.whtService = m === 6 ? 400 : 0;
    books.employees = staff();
    books.notes = m === 10 ? "Draft — check the import VAT invoice before filing." : "";
    books.status = m < 10 ? "closed" : "draft";
    months[monthKey(year, m)] = books;
  }
  const y = emptyYear();
  y.cogs = 24800;
  y.accountingDep = 1400;
  y.expenses = [
    { id: uid(), category: "salary", amount: 16900, deductible: true },
    { id: uid(), category: "rent", amount: 6500, deductible: true },
    { id: uid(), category: "utilities", amount: 1860, deductible: true },
    { id: uid(), category: "supplies", amount: 980, deductible: true },
    { id: uid(), category: "entertainment", amount: 640, deductible: false },
    { id: uid(), category: "fines", amount: 80, deductible: false },
  ];
  y.assets = [
    { id: uid(), name: "កែលម្អហាង · Shop fit-out", assetClass: 1, cost: 18000, openingTaxBook: 18000, months: 10 },
    { id: uid(), name: "ម៉ាស៊ីនកាហ្វេ · Espresso machine", assetClass: 3, cost: 6400, openingTaxBook: 6400, months: 10 },
    { id: uid(), name: "កុំព្យូទ័រ · Computers", assetClass: 2, cost: 1200, openingTaxBook: 1200, months: 10 },
  ];
  return {
    v: 1,
    company,
    months,
    years: { [String(year)]: y },
    lang: "kh",
    theme: "auto",
    sample: true,
    viewYear: year,
  };
}
