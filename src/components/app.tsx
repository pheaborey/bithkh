import { useEffect, useState } from "react";
import {
  Building2,
  CalendarRange,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Monitor,
  Moon,
  Scale,
  Sun,
} from "lucide-react";
import { useBooks } from "@/lib/books";
import { filingCue, type Lang, type ThemeMode } from "@/lib/tax-engine";
import { Annual } from "@/components/annual";
import { CompanyView } from "@/components/company-view";
import { Dashboard } from "@/components/dashboard";
import { ExcelView } from "@/components/excel-view";
import { Monthly } from "@/components/monthly";
import { Rules } from "@/components/rules";

type View = "dashboard" | "monthly" | "annual" | "excel" | "rules" | "company";

const NAV: { id: View; key: "navDashboard" | "navMonthly" | "navAnnual" | "navExcel" | "navRules" | "navCompany"; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", key: "navDashboard", icon: LayoutDashboard },
  { id: "monthly", key: "navMonthly", icon: CalendarRange },
  { id: "annual", key: "navAnnual", icon: Landmark },
  { id: "excel", key: "navExcel", icon: FileSpreadsheet },
  { id: "rules", key: "navRules", icon: Scale },
  { id: "company", key: "navCompany", icon: Building2 },
];

export function App() {
  const { ready, state, tr, setLang, setTheme, dismissSample, clearAll } = useBooks();
  const cue = filingCue(new Date());
  const [view, setView] = useState<View>("dashboard");
  const [focus, setFocus] = useState({ year: cue.periodYear, month: cue.periodMonth });
  const [darkSys, setDarkSys] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setDarkSys(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const resolved = state.theme === "auto" ? (darkSys ? "dark" : "light") : state.theme;

  useEffect(() => {
    document.documentElement.lang = state.lang === "kh" ? "km" : "en";
    document.documentElement.dataset.theme = resolved;
    document.title = state.lang === "kh" ? "បិទបញ្ជី · Close Ledger" : "Close Ledger · បិទបញ្ជី";
  }, [state.lang, resolved]);

  const name =
    state.lang === "kh"
      ? state.company.nameKh || state.company.nameEn || tr("appName")
      : state.company.nameEn || state.company.nameKh || tr("appTag");

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-fg" data-theme="light">
        <div className="text-center">
          <p className="text-2xl font-semibold">បិទបញ្ជី</p>
          <p className="text-sm text-muted">Close Ledger</p>
        </div>
      </div>
    );
  }

  return (
    <div data-theme={resolved} className="min-h-screen bg-bg text-fg">
      <div className="mx-auto flex min-h-screen max-w-7xl">
        <aside className="no-print hidden w-56 shrink-0 flex-col border-r border-line bg-surface p-4 md:flex">
          <Brand lang={state.lang} />
          <nav className="mt-6 flex flex-col gap-1">
            {NAV.map((item) => (
              <NavBtn key={item.id} active={view === item.id} onClick={() => setView(item.id)} icon={item.icon} label={tr(item.key)} />
            ))}
          </nav>
          <p className="mt-auto pt-6 text-xs leading-relaxed text-muted">{tr("savedHere")}</p>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="no-print sticky top-0 z-10 border-b border-line bg-bg/95 px-4 py-3 backdrop-blur md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 md:pl-0">
                <p className="truncate text-sm font-semibold">{name}</p>
                <p className="truncate text-xs text-muted">
                  {state.company.tin || "TIN"} · {tr("gdtClass")} {state.company.taxpayerClass}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg bg-sunken p-1">
                  {(["kh", "en"] as Lang[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={state.lang === l}
                      onClick={() => setLang(l)}
                      className={`h-9 rounded-md px-3 text-sm ${state.lang === l ? "bg-surface font-medium" : "text-muted"}`}
                    >
                      {l === "kh" ? tr("langKh") : tr("langEn")}
                    </button>
                  ))}
                </div>
                <div className="flex rounded-lg bg-sunken p-1">
                  {(
                    [
                      ["light", Sun, tr("themeLight")],
                      ["dark", Moon, tr("themeDark")],
                      ["auto", Monitor, tr("themeAuto")],
                    ] as const
                  ).map(([id, Icon, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={state.theme === id}
                      title={label}
                      onClick={() => setTheme(id as ThemeMode)}
                      className={`flex h-9 items-center gap-1 rounded-md px-2 text-sm ${state.theme === id ? "bg-surface font-medium" : "text-muted"}`}
                    >
                      <Icon className="size-4" />
                      <span className="hidden lg:inline">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <nav className="mt-3 flex gap-1 overflow-x-auto md:hidden">
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`h-10 shrink-0 rounded-lg px-3 text-sm ${view === item.id ? "bg-accent text-accent-fg" : "bg-sunken"}`}
                >
                  {tr(item.key)}
                </button>
              ))}
            </nav>
          </header>
          <main className="px-4 py-4 md:px-6 md:py-6">
            {state.sample ? (
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-3 text-sm">
                <p className="max-w-3xl leading-relaxed">{tr("sampleBanner")}</p>
                <div className="flex gap-2">
                  <button type="button" className="h-10 rounded-lg bg-accent px-3 text-sm font-medium text-accent-fg" onClick={dismissSample}>
                    {tr("sampleKeep")}
                  </button>
                  <button
                    type="button"
                    className="h-10 rounded-lg bg-sunken px-3 text-sm"
                    onClick={() => {
                      if (window.confirm(tr("clearConfirm"))) clearAll();
                    }}
                  >
                    {tr("sampleClear")}
                  </button>
                </div>
              </div>
            ) : null}
            {view === "dashboard" ? (
              <Dashboard
                onOpenMonth={(y, m) => {
                  setFocus({ year: y, month: m });
                  setView("monthly");
                }}
                onOpenAnnual={() => setView("annual")}
              />
            ) : null}
            {view === "monthly" ? <Monthly year={focus.year} month={focus.month} onChange={(y, m) => setFocus({ year: y, month: m })} /> : null}
            {view === "annual" ? (
              <Annual
                onOpenMonth={(y, m) => {
                  setFocus({ year: y, month: m });
                  setView("monthly");
                }}
              />
            ) : null}
            {view === "excel" ? <ExcelView /> : null}
            {view === "rules" ? <Rules /> : null}
            {view === "company" ? <CompanyView /> : null}
            <p className="mt-8 max-w-3xl text-xs leading-relaxed text-muted">{tr("disclaimer")}</p>
          </main>
        </div>
      </div>
    </div>
  );
}

function Brand({ lang }: { lang: Lang }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-xs font-semibold text-accent-fg">ប</span>
      <span>
        <span className="block text-sm font-semibold leading-tight">{lang === "kh" ? "បិទបញ្ជី" : "Close Ledger"}</span>
        <span className="block text-xs text-muted">{lang === "kh" ? "Close Ledger" : "បិទបញ្ជី"}</span>
      </span>
    </div>
  );
}

function NavBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof LayoutDashboard;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-11 items-center gap-2 rounded-lg px-3 text-left text-sm ${active ? "bg-accent text-accent-fg" : "hover:bg-sunken"}`}
    >
      <Icon className="size-4 shrink-0" />
      {label}
    </button>
  );
}
