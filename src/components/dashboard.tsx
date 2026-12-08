import { lazy, Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { useBooks, useAnnual } from "@/lib/books";
import { monthName, formatDate, formatMoney } from "@/lib/i18n";
import {
  annualDeadline,
  classHint,
  filingCue,
  parseKey,
  type TaxpayerClass,
} from "@/lib/tax-engine";
import { Btn, Card, Pill } from "@/components/ui";

const MonthChart = lazy(() => import("@/components/month-chart").then((m) => ({ default: m.MonthChart })));

export function Dashboard({
  onOpenMonth,
  onOpenAnnual,
}: {
  onOpenMonth: (year: number, month: number) => void;
  onOpenAnnual: () => void;
}) {
  const { state, tr, setViewYear } = useBooks();
  const { annual, yearBooks } = useAnnual(state.viewYear);
  const cue = filingCue(new Date());
  const due = annualDeadline(state.viewYear, state.company.fyEndMonth);
  const c = state.company.currency;
  const hint = classHint(annual, state.company);
  const pastOpen = annual.keys.filter((k) => {
    const p = parseKey(k);
    const start = new Date(p.year, p.month - 1, 1);
    const thisMonth = new Date();
    const current = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1);
    return start < current && state.months[k]?.status !== "closed";
  });
  const rentExp = (yearBooks.expenses ?? []).some((e) => e.category === "rent" && e.amount > 0);
  const rentTax = annual.months.reduce((s, m) => s + m.whtRent, 0);
  const entityMismatch =
    (state.company.entity === "company" && state.company.taxpayerClass === "small") ||
    ((state.company.entity === "branch" || state.company.entity === "qip") &&
      (state.company.taxpayerClass === "small" || state.company.taxpayerClass === "medium"));
  const warnings: string[] = [];
  if (pastOpen.length) warnings.push(tr("warnUnclosed", { n: pastOpen.length }));
  if (rentExp && rentTax === 0 && annual.monthsEntered > 0) warnings.push(tr("warnRent"));
  if (entityMismatch) warnings.push(tr("warnEntity"));

  const className = (k: TaxpayerClass | "below") =>
    k === "small"
      ? tr("classSmall")
      : k === "medium"
        ? tr("classMedium")
        : k === "large"
          ? tr("classLarge")
          : k === "large10b"
            ? tr("classLarge10")
            : tr("classSmall");

  const chart = annual.months.map((m) => {
    const p = parseKey(m.key);
    return {
      name: monthName(state.lang, p.month, true),
      vat: m.vatPayable,
      ptoi: m.ptoi,
      wht: m.whtRemit,
      salary: m.salaryTax + m.fringeTax,
      other: m.otherTax,
    };
  });

  const years = yearChoices(state.viewYear, Object.keys(state.months));
  const balanceTone = annual.balance > 0 ? "text-danger" : annual.balance < 0 ? "text-accent" : "text-fg";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{tr("dashboard")}</h1>
          <p className="text-sm text-muted">
            {tr("fyLabel")} {state.viewYear}
          </p>
        </div>
        <label className="text-sm">
          <span className="mr-2 text-muted">{tr("changeYear")}</span>
          <select
            className="h-11 rounded-lg border border-line bg-surface px-3"
            value={state.viewYear}
            onChange={(e) => setViewYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card
          title={tr("nextDeadline")}
          action={
            <Btn kind="primary" onClick={() => onOpenMonth(cue.periodYear, cue.periodMonth)}>
              {tr("openPeriod")}
              <ArrowUpRight className="size-4" />
            </Btn>
          }
        >
          <p className="text-sm text-muted">{tr("period")}</p>
          <p className="text-lg font-semibold">
            {monthName(state.lang, cue.periodMonth)} {cue.periodYear}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-sunken px-3 py-2">
              <p className="text-xs text-muted">{tr("dueManual")}</p>
              <p className="nums font-medium">{formatDate(state.lang, cue.manual)}</p>
            </div>
            <div className="rounded-lg bg-sunken px-3 py-2">
              <p className="text-xs text-muted">{tr("dueEfile")}</p>
              <p className="nums font-medium">{formatDate(state.lang, cue.efile)}</p>
            </div>
          </div>
          <p className={`mt-3 text-sm leading-relaxed ${cue.overdue ? "text-danger" : "text-muted"}`}>
            {cue.overdue ? tr("overdue") : cue.manualPassed ? tr("manualPassed") : tr("onTime")}
          </p>
        </Card>

        <Card title={tr("ytdRemitted")}>
          <p className="nums text-2xl font-semibold">{formatMoney(annual.monthlyRemit, c)}</p>
          <p className="mt-1 text-sm text-muted">
            {tr("turnover")} · {formatMoney(annual.turnover, c)}
          </p>
          <p className="mt-3 text-sm text-muted">
            {tr("monthsClosed")} · {annual.monthsClosed} / 12
          </p>
        </Card>

        <Card
          title={tr("annualCard")}
          action={
            <Btn onClick={onOpenAnnual}>
              {tr("navAnnual")}
              <ArrowUpRight className="size-4" />
            </Btn>
          }
        >
          <p className="text-sm text-muted">{annual.balance >= 0 ? tr("toiEstimate") : tr("toiOver")}</p>
          <p className={`nums text-2xl font-semibold ${balanceTone}`}>{formatMoney(Math.abs(annual.balance), c)}</p>
          <p className="mt-3 text-sm text-muted">
            {tr("annualDue")} · {formatDate(state.lang, due)}
          </p>
          <p className="mt-1 text-sm text-muted">
            {tr("patent")} · {formatMoney(annual.patentKhr, "KHR")}
          </p>
        </Card>
      </div>

      <Card title={tr("chartTitle")}>
        <Suspense fallback={<div className="h-52" />}>
          <MonthChart data={chart} tr={tr} />
        </Suspense>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={tr("monthList")}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {annual.months.map((m) => {
              const p = parseKey(m.key);
              const st = state.months[m.key]?.status;
              return (
                <li key={m.key}>
                  <button
                    type="button"
                    onClick={() => onOpenMonth(p.year, p.month)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-line px-3 py-2 text-left hover:border-accent sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                  >
                    <span className="text-sm font-medium">
                      {monthName(state.lang, p.month, true)} {p.year}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="nums text-xs text-muted">{m.entered ? formatMoney(m.total, c) : "—"}</span>
                      <Pill tone={st === "closed" ? "accent" : m.entered ? "warn" : "sunken"}>
                        {st === "closed" ? tr("statusClosed") : m.entered ? tr("statusDraft") : tr("statusEmpty")}
                      </Pill>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="space-y-3">
          <Card title={tr("warnTitle")}>
            {warnings.length === 0 ? (
              <p className="text-sm text-muted">{tr("noWarn")}</p>
            ) : (
              <ul className="space-y-2">
                {warnings.map((w) => (
                  <li key={w} className="rounded-lg bg-sunken px-3 py-2 text-sm leading-relaxed text-warn">
                    {w}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {hint.suggested ? (
            <Card title={tr("classNote")}>
              <p className="text-sm leading-relaxed">
                {hint.suggested === "below"
                  ? tr("belowRegime")
                  : hint.suggested === state.company.taxpayerClass
                    ? tr("classOk")
                    : tr("classDiff", { class: className(hint.suggested) })}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted">{tr("partialNote")}</p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function yearChoices(current: number, monthKeys: string[]): number[] {
  const set = new Set<number>([current - 1, current, current + 1, new Date().getFullYear()]);
  for (const k of monthKeys) {
    const y = Number(k.slice(0, 4));
    if (y) set.add(y);
  }
  return [...set].sort();
}
