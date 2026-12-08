import { useState } from "react";
import { useBooks } from "@/lib/books";
import { formatDate, monthName } from "@/lib/i18n";
import {
  computeAnnual,
  emptyYear,
  fyEndingYear,
  monthlyDeadlines,
  monthKey,
  shiftMonth,
  uid,
  type Employee,
  type MonthBooks,
} from "@/lib/tax-engine";
import { Btn, Card, Dual, Field, inputCls, Line, MoneyInput, Pill } from "@/components/ui";

const NUM_FIELDS = [
  "sales10",
  "sales0",
  "salesExempt",
  "otherTurnover",
  "purchases10",
  "importVat",
  "reverseCharge",
  "whtService",
  "whtRoyalty",
  "whtInterest",
  "whtRent",
  "whtNrDividend",
  "whtNrInterest",
  "whtNrRoyalty",
  "whtNrService",
  "whtNrRent",
  "otherTax",
] as const;

export function Monthly({
  year,
  month,
  onChange,
}: {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
}) {
  const { state, tr, patchMonth, setEmployees, setMonthStatus, copyPrevious, ensureMonth } = useBooks();
  const key = monthKey(year, month);
  const books = state.months[key];
  const locked = books?.status === "closed";
  const fy = fyEndingYear(year, month, state.company.fyEndMonth);
  const annual = computeAnnual(fy, state.company, state.months, state.years[String(fy)] ?? emptyYear());
  const result = annual.months.find((m) => m.key === key)!;
  const dates = monthlyDeadlines(year, month);
  const c = state.company.currency;
  const [note, setNote] = useState("");

  function setNum<K extends (typeof NUM_FIELDS)[number]>(field: K, value: number) {
    if (!books) ensureMonth(key);
    patchMonth(key, { [field]: value } as Partial<MonthBooks>);
  }

  function updateEmployee(id: string, p: Partial<Employee>) {
    const list = (books?.employees ?? []).map((e) => (e.id === id ? { ...e, ...p } : e));
    setEmployees(key, list);
  }

  const years: number[] = [];
  for (let y = new Date().getFullYear() - 2; y <= new Date().getFullYear() + 1; y++) years.push(y);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{tr("monthly")}</h1>
          <p className="text-sm text-muted">{tr("draftHint")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className={inputCls + " w-auto"} value={month} onChange={(e) => onChange(year, Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {monthName(state.lang, i + 1)}
              </option>
            ))}
          </select>
          <select className={inputCls + " w-auto"} value={year} onChange={(e) => onChange(Number(e.target.value), month)}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <Pill tone={locked ? "accent" : "warn"}>{locked ? tr("statusClosed") : tr("statusDraft")}</Pill>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          {locked ? <p className="rounded-lg bg-sunken px-3 py-2 text-sm">{tr("locked")}</p> : null}
          <div className="no-print flex flex-wrap gap-2">
            <Btn
              disabled={locked}
              onClick={() => {
                const r = copyPrevious(key);
                setNote(r === "ok" ? tr("copied") : tr("nothingToCopy"));
              }}
            >
              {tr("copyPrev")}
            </Btn>
            {locked ? (
              <Btn kind="primary" onClick={() => setMonthStatus(key, "draft")}>
                {tr("reopen")}
              </Btn>
            ) : (
              <Btn
                kind="primary"
                onClick={() => {
                  ensureMonth(key);
                  setMonthStatus(key, "closed");
                }}
              >
                {tr("closeMonth")}
              </Btn>
            )}
            <Btn className="no-print" onClick={() => window.print()}>
              {tr("print")}
            </Btn>
          </div>
          {note ? <p className="text-sm text-accent">{note}</p> : null}

          <Card title={tr("secSales")} kicker={`${tr("step")} 1`} hint={tr("hintExVat")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={tr("sales10")}>
                <MoneyInput disabled={locked} value={books?.sales10 ?? 0} onChange={(n) => setNum("sales10", n)} />
              </Field>
              <Field label={tr("sales0")}>
                <MoneyInput disabled={locked} value={books?.sales0 ?? 0} onChange={(n) => setNum("sales0", n)} />
              </Field>
              <Field label={tr("salesExempt")}>
                <MoneyInput disabled={locked} value={books?.salesExempt ?? 0} onChange={(n) => setNum("salesExempt", n)} />
              </Field>
              <Field label={tr("otherTurnover")}>
                <MoneyInput disabled={locked} value={books?.otherTurnover ?? 0} onChange={(n) => setNum("otherTurnover", n)} />
              </Field>
            </div>
          </Card>

          <Card
            title={tr("secVat")}
            kicker={`${tr("step")} 2`}
            hint={result.deemed ? tr("deemedOn") : tr("deemedOff")}
            action={
              <Btn
                disabled={locked}
                onClick={() => {
                  ensureMonth(key);
                  patchMonth(key, { deemedInput: !result.deemed });
                }}
              >
                {result.deemed ? tr("useActual") : tr("useDeemed")}
              </Btn>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={tr("purchases10")} hint={tr("vatBase")}>
                <MoneyInput disabled={locked || result.deemed} value={books?.purchases10 ?? 0} onChange={(n) => setNum("purchases10", n)} />
              </Field>
              <Field label={tr("importVat")}>
                <MoneyInput disabled={locked} value={books?.importVat ?? 0} onChange={(n) => setNum("importVat", n)} />
              </Field>
              <Field label={tr("reverseCharge")}>
                <MoneyInput disabled={locked} value={books?.reverseCharge ?? 0} onChange={(n) => setNum("reverseCharge", n)} />
              </Field>
              <label className="flex items-center gap-2 pt-7 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-accent"
                  disabled={locked}
                  checked={books?.claimReverse !== false}
                  onChange={(e) => {
                    ensureMonth(key);
                    patchMonth(key, { claimReverse: e.target.checked });
                  }}
                />
                {tr("claimReverse")}
              </label>
            </div>
          </Card>

          <Card title={tr("secWht")} kicker={`${tr("step")} 3`} hint={state.company.taxpayerClass === "small" ? tr("smallWht") : tr("whtHint")}>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["whtService", "whtService"],
                  ["whtRoyalty", "whtRoyalty"],
                  ["whtInterest", "whtInterest"],
                  ["whtRent", "whtRent"],
                  ["whtNrService", "whtNrService"],
                  ["whtNrRent", "whtNrRent"],
                  ["whtNrRoyalty", "whtNrRoyalty"],
                  ["whtNrInterest", "whtNrInterest"],
                  ["whtNrDividend", "whtNrDividend"],
                ] as const
              ).map(([field, label]) => (
                <Field key={field} label={tr(label)} hint={tr("whtBase")}>
                  <MoneyInput disabled={locked} value={books?.[field] ?? 0} onChange={(n) => setNum(field, n)} />
                </Field>
              ))}
            </div>
          </Card>

          <Card title={tr("secPay")} kicker={`${tr("step")} 4`} hint={tr("payHint")}>
            <div className="space-y-3">
              {(books?.employees ?? []).map((e) => {
                const line = result.payroll.find((p) => p.id === e.id);
                return (
                  <div key={e.id} className="rounded-lg border border-line p-3">
                    <div className="grid gap-3 md:grid-cols-6">
                      <label className="md:col-span-2">
                        <span className="mb-1.5 block text-xs text-muted">{tr("empName")}</span>
                        <input
                          className={inputCls + " w-full"}
                          disabled={locked}
                          value={e.name}
                          onChange={(ev) => updateEmployee(e.id, { name: ev.target.value })}
                        />
                      </label>
                      <label>
                        <span className="mb-1.5 block text-xs text-muted">{tr("resident")}</span>
                        <select
                          className={inputCls + " w-full"}
                          disabled={locked}
                          value={e.resident ? "y" : "n"}
                          onChange={(ev) => updateEmployee(e.id, { resident: ev.target.value === "y" })}
                        >
                          <option value="y">{tr("resident")}</option>
                          <option value="n">{tr("nonResident")}</option>
                        </select>
                      </label>
                      <label>
                        <span className="mb-1.5 block text-xs text-muted">{tr("gross")}</span>
                        <MoneyInput disabled={locked} value={e.gross} onChange={(n) => updateEmployee(e.id, { gross: n })} />
                      </label>
                      <label>
                        <span className="mb-1.5 block text-xs text-muted">{tr("children")}</span>
                        <input
                          className={inputCls + " w-full"}
                          disabled={locked || !e.resident}
                          inputMode="numeric"
                          value={e.children}
                          onChange={(ev) => updateEmployee(e.id, { children: Math.min(4, Math.max(0, Number(ev.target.value) || 0)) })}
                        />
                      </label>
                      <label>
                        <span className="mb-1.5 block text-xs text-muted">{tr("fringe")}</span>
                        <MoneyInput disabled={locked} value={e.fringe} onChange={(n) => updateEmployee(e.id, { fringe: n })} />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="size-4 accent-accent"
                          disabled={locked || !e.resident}
                          checked={e.spouse}
                          onChange={(ev) => updateEmployee(e.id, { spouse: ev.target.checked })}
                        />
                        {tr("spouse")}
                      </label>
                      <span className="nums text-muted">
                        {tr("taxKhr")} {line ? line.taxKhr.toLocaleString("en-US") : 0} ៛
                      </span>
                      <Btn kind="danger" disabled={locked} onClick={() => setEmployees(key, (books?.employees ?? []).filter((x) => x.id !== e.id))}>
                        {tr("remove")}
                      </Btn>
                    </div>
                  </div>
                );
              })}
              <Btn
                disabled={locked}
                onClick={() =>
                  setEmployees(key, [
                    ...(books?.employees ?? []),
                    { id: uid(), name: "", resident: true, gross: 0, spouse: false, children: 0, fringe: 0 },
                  ])
                }
              >
                {tr("addEmployee")}
              </Btn>
            </div>
          </Card>

          <Card title={tr("otherTax")} hint={tr("otherTaxHint")}>
            <MoneyInput disabled={locked} value={books?.otherTax ?? 0} onChange={(n) => setNum("otherTax", n)} />
          </Card>

          <Card title={tr("secNotes")}>
            <textarea
              className={inputCls + " !h-24 w-full py-2"}
              disabled={locked}
              placeholder={tr("notesPh")}
              value={books?.notes ?? ""}
              onChange={(e) => {
                ensureMonth(key);
                patchMonth(key, { notes: e.target.value });
              }}
            />
          </Card>
        </div>

        <aside className="print-sheet space-y-3 xl:sticky xl:top-4">
          <section className="rounded-lg border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{tr("summary")}</h2>
              <span className="text-xs text-muted">
                {monthName(state.lang, month)} {year}
              </span>
            </div>
            <Line label={tr("turnover")} amount={result.turnover} currency={c} rate={state.company.rate} />
            <Line label={tr("outputVat")} amount={result.outputVat} currency={c} rate={state.company.rate} />
            <Line label={tr("inputVat")} amount={result.inputVat} currency={c} rate={state.company.rate} />
            <Line label={tr("creditIn")} amount={result.priorCredit} currency={c} rate={state.company.rate} />
            <Line
              label={result.vatPayable > 0 ? tr("vatPayable") : tr("vatCredit")}
              amount={result.vatPayable > 0 ? result.vatPayable : result.vatCreditOut}
              currency={c}
              rate={state.company.rate}
              tone={result.vatPayable > 0 ? "due" : "good"}
            />
            <Line label={tr("ptoi")} amount={result.ptoi} currency={c} rate={state.company.rate} />
            <Line label={tr("whtTotal")} amount={result.whtRemit} currency={c} rate={state.company.rate} />
            {result.whtRelieved > 0 ? (
              <Line label={tr("whtRelieved")} amount={result.whtRelieved} currency={c} rate={state.company.rate} />
            ) : null}
            <Line label={tr("tosTotal")} amount={result.salaryTax} currency={c} rate={state.company.rate} />
            <Line label={tr("fringeTax")} amount={result.fringeTax} currency={c} rate={state.company.rate} />
            <Line label={tr("otherTax")} amount={result.otherTax} currency={c} rate={state.company.rate} />
            <div className="mt-3 rounded-lg bg-sunken px-3 py-3">
              <p className="text-xs text-muted">{tr("totalDue")}</p>
              <Dual amount={result.total} currency={c} rate={state.company.rate} strong />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {tr("dueManual")}: {formatDate(state.lang, dates.manual)}
              <br />
              {tr("dueEfile")}: {formatDate(state.lang, dates.efile)}
            </p>
            <p className="mt-2 text-xs text-muted">
              {tr("rateUsed")} {state.company.rate.toLocaleString("en-US")}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">{tr("notLegal")}</p>
          </section>
          <div className="no-print flex gap-2">
            <Btn
              onClick={() => {
                const p = shiftMonth(year, month, -1);
                onChange(p.year, p.month);
              }}
            >
              ←
            </Btn>
            <Btn
              onClick={() => {
                const p = shiftMonth(year, month, 1);
                onChange(p.year, p.month);
              }}
            >
              →
            </Btn>
          </div>
        </aside>
      </div>
    </div>
  );
}
