import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { t, type MsgKey } from "@/lib/i18n";
import { blankState, makeSample, type AppState } from "@/lib/sample";
import {
  computeAnnual,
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

const KEY = "banchi-kh-v1";

function num(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function fillMonth(raw: Partial<MonthBooks> | undefined): MonthBooks {
  const base = emptyMonth();
  if (!raw) return base;
  const employees = Array.isArray(raw.employees)
    ? raw.employees.map((e) => ({
        id: e.id || uid(),
        name: String(e.name ?? ""),
        resident: e.resident !== false,
        gross: num(e.gross),
        spouse: !!e.spouse,
        children: num(e.children),
        fringe: num(e.fringe),
      }))
    : [];
  return {
    ...base,
    ...raw,
    sales10: num(raw.sales10),
    sales0: num(raw.sales0),
    salesExempt: num(raw.salesExempt),
    otherTurnover: num(raw.otherTurnover),
    purchases10: num(raw.purchases10),
    importVat: num(raw.importVat),
    reverseCharge: num(raw.reverseCharge),
    claimReverse: raw.claimReverse !== false,
    deemedInput: raw.deemedInput === true ? true : raw.deemedInput === false ? false : null,
    whtService: num(raw.whtService),
    whtRoyalty: num(raw.whtRoyalty),
    whtInterest: num(raw.whtInterest),
    whtRent: num(raw.whtRent),
    whtNrDividend: num(raw.whtNrDividend),
    whtNrInterest: num(raw.whtNrInterest),
    whtNrRoyalty: num(raw.whtNrRoyalty),
    whtNrService: num(raw.whtNrService),
    whtNrRent: num(raw.whtNrRent),
    otherTax: num(raw.otherTax),
    employees,
    notes: String(raw.notes ?? ""),
    status: raw.status === "closed" ? "closed" : "draft",
  };
}

function fillYear(raw: Partial<YearBooks> | undefined): YearBooks {
  const base = emptyYear();
  if (!raw) return base;
  return {
    ...base,
    cogs: num(raw.cogs),
    accountingDep: num(raw.accountingDep),
    lossCarry: num(raw.lossCarry),
    otherAdd: num(raw.otherAdd),
    otherDeduct: num(raw.otherDeduct),
    insurancePremiums: raw.insurancePremiums == null ? null : num(raw.insurancePremiums),
    openingVatCredit: num(raw.openingVatCredit),
    halfPatent: !!raw.halfPatent,
    status: raw.status === "closed" ? "closed" : "draft",
    expenses: Array.isArray(raw.expenses)
      ? raw.expenses.map((e) => ({
          id: e.id || uid(),
          category: String(e.category ?? "other"),
          amount: num(e.amount),
          deductible: e.deductible !== false,
        }))
      : [],
    assets: Array.isArray(raw.assets)
      ? raw.assets.map((a) => ({
          id: a.id || uid(),
          name: String(a.name ?? ""),
          assetClass: ([1, 2, 3, 4].includes(Number(a.assetClass)) ? Number(a.assetClass) : 4) as 1 | 2 | 3 | 4,
          cost: num(a.cost),
          openingTaxBook: num(a.openingTaxBook),
          months: num(a.months, 12),
        }))
      : [],
  };
}

export function normalize(raw: Partial<AppState> | null | undefined): AppState {
  const base = blankState();
  if (!raw || typeof raw !== "object") return base;
  const company = { ...base.company, ...(raw.company ?? {}) };
  company.rate = num(company.rate, 4100) || 4100;
  company.locations = Math.max(1, num(company.locations, 1));
  company.fyEndMonth = Math.min(12, Math.max(1, num(company.fyEndMonth, 12)));
  const months: AppState["months"] = {};
  for (const [k, v] of Object.entries(raw.months ?? {})) {
    if (/^\d{4}-\d{2}$/.test(k)) months[k] = fillMonth(v);
  }
  const years: AppState["years"] = {};
  for (const [k, v] of Object.entries(raw.years ?? {})) {
    if (/^\d{4}$/.test(k)) years[k] = fillYear(v);
  }
  const lang: Lang = raw.lang === "en" ? "en" : "kh";
  const theme: ThemeMode = raw.theme === "light" || raw.theme === "dark" ? raw.theme : "auto";
  return {
    v: 1,
    company,
    months,
    years,
    lang,
    theme,
    sample: !!raw.sample,
    viewYear: num(raw.viewYear, new Date().getFullYear()) || new Date().getFullYear(),
  };
}

interface Api {
  ready: boolean;
  state: AppState;
  tr: (key: MsgKey, vars?: Record<string, string | number>) => string;
  setLang: (lang: Lang) => void;
  setTheme: (theme: ThemeMode) => void;
  setViewYear: (year: number) => void;
  patchCompany: (p: Partial<Company>) => void;
  patchMonth: (key: string, p: Partial<MonthBooks>) => void;
  ensureMonth: (key: string) => void;
  setEmployees: (key: string, employees: Employee[]) => void;
  setMonthStatus: (key: string, status: "draft" | "closed") => void;
  copyPrevious: (key: string) => "ok" | "empty";
  patchYear: (year: number, p: Partial<YearBooks>) => void;
  setYearStatus: (year: number, status: "draft" | "closed") => void;
  replaceAll: (next: AppState) => void;
  clearAll: () => void;
  dismissSample: () => void;
  loadSample: () => void;
}

const Ctx = createContext<Api | null>(null);

export function BooksProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(blankState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState(normalize(JSON.parse(raw) as AppState));
      else setState(makeSample());
    } catch {
      setState(makeSample());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const api = useMemo<Api>(() => {
    const tr: Api["tr"] = (key, vars) => t(state.lang, key, vars);
    return {
      ready,
      state,
      tr,
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setViewYear: (viewYear) => setState((s) => ({ ...s, viewYear })),
      patchCompany: (p) => setState((s) => ({ ...s, sample: s.sample, company: { ...s.company, ...p } })),
      ensureMonth: (key) =>
        setState((s) => (s.months[key] ? s : { ...s, months: { ...s.months, [key]: emptyMonth() } })),
      patchMonth: (key, p) =>
        setState((s) => {
          const cur = s.months[key] ?? emptyMonth();
          if (cur.status === "closed") return s;
          return { ...s, months: { ...s.months, [key]: { ...cur, ...p, status: cur.status } } };
        }),
      setEmployees: (key, employees) =>
        setState((s) => {
          const cur = s.months[key] ?? emptyMonth();
          if (cur.status === "closed") return s;
          return { ...s, months: { ...s.months, [key]: { ...cur, employees } } };
        }),
      setMonthStatus: (key, status) =>
        setState((s) => {
          const cur = s.months[key] ?? emptyMonth();
          return { ...s, months: { ...s.months, [key]: { ...cur, status } } };
        }),
      copyPrevious: (key) => {
        const [ys, ms] = key.split("-").map(Number);
        const prev = ms === 1 ? monthKey(ys - 1, 12) : monthKey(ys, ms - 1);
        const src = state.months[prev];
        if (!src) return "empty";
        setState((s) => {
          const cur = s.months[key];
          if (cur?.status === "closed") return s;
          return {
            ...s,
            months: {
              ...s.months,
              [key]: {
                ...src,
                employees: src.employees.map((e) => ({ ...e, id: uid() })),
                notes: "",
                status: "draft",
              },
            },
          };
        });
        return "ok";
      },
      patchYear: (year, p) =>
        setState((s) => {
          const cur = s.years[String(year)] ?? emptyYear();
          if (cur.status === "closed") return s;
          return { ...s, years: { ...s.years, [String(year)]: { ...cur, ...p } } };
        }),
      setYearStatus: (year, status) =>
        setState((s) => {
          const cur = s.years[String(year)] ?? emptyYear();
          return { ...s, years: { ...s.years, [String(year)]: { ...cur, status } } };
        }),
      replaceAll: (next) => setState(normalize(next)),
      clearAll: () => setState((s) => ({ ...blankState(), lang: s.lang, theme: s.theme })),
      dismissSample: () => setState((s) => ({ ...s, sample: false })),
      loadSample: () => setState((s) => ({ ...makeSample(), lang: s.lang, theme: s.theme })),
    };
  }, [ready, state]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useBooks(): Api {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("books");
  return ctx;
}

export function useAnnual(year: number) {
  const { state } = useBooks();
  const yearBooks = state.years[String(year)] ?? emptyYear();
  const annual = computeAnnual(year, state.company, state.months, yearBooks);
  return { yearBooks, annual };
}
