import { useState } from "react";
import { useBooks, useAnnual } from "@/lib/books";
import { monthName, formatDate, formatMoney, type MsgKey } from "@/lib/i18n";
import { annualDeadline, EXPENSE_PRESETS, parseKey, uid, type Asset } from "@/lib/tax-engine";
import { Btn, Card, Dual, Field, inputCls, Line, MoneyInput, Pill } from "@/components/ui";

export function Annual({ onOpenMonth }: { onOpenMonth: (year: number, month: number) => void }) {
  const { state, tr, setViewYear, patchYear, setYearStatus } = useBooks();
  const year = state.viewYear;
  const { annual, yearBooks } = useAnnual(year);
  const locked = yearBooks.status === "closed";
  const c = state.company.currency;
  const due = annualDeadline(year, state.company.fyEndMonth);
  const [note, setNote] = useState("");
  const purchases = annual.months.reduce((s, m) => s + (state.months[m.key]?.purchases10 ?? 0), 0);

  function patch(p: Partial<typeof yearBooks>) {
    patchYear(year, p);
  }

  const years: number[] = [];
  for (let y = new Date().getFullYear() - 2; y <= new Date().getFullYear() + 1; y++) years.push(y);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{tr("annual")}</h1>
          <p className="text-sm text-muted">
            {tr("fyLabel")} {monthName(state.lang, state.company.fyEndMonth)} {year} · {tr("annualDue")} {formatDate(state.lang, due)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select className={inputCls + " w-auto"} value={year} onChange={(e) => setViewYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <Pill tone={locked ? "accent" : "warn"}>{locked ? tr("statusClosed") : tr("statusDraft")}</Pill>
        </div>
      </div>

      {locked ? <p className="rounded-lg bg-sunken px-3 py-2 text-sm">{tr("yearLocked")}</p> : null}
      <div className="no-print flex flex-wrap gap-2">
        {locked ? (
          <Btn kind="primary" onClick={() => setYearStatus(year, "draft")}>
            {tr("reopen")}
          </Btn>
        ) : (
          <Btn kind="primary" onClick={() => setYearStatus(year, "closed")}>
            {tr("closeYear")}
          </Btn>
        )}
        <Btn onClick={() => window.print()}>{tr("print")}</Btn>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <Card title={tr("rollup")}>
            <div className="grid gap-2 sm:grid-cols-2">
              {annual.months.map((m) => {
                const p = parseKey(m.key);
                const st = state.months[m.key]?.status;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => onOpenMonth(p.year, p.month)}
                    className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-left text-sm hover:border-accent"
                  >
                    <span>
                      {monthName(state.lang, p.month, true)} {p.year}
                    </span>
                    <span className="nums text-muted">{m.entered ? formatMoney(m.turnover, c) : tr("notEntered")}</span>
                    <Pill tone={st === "closed" ? "accent" : "sunken"}>{st === "closed" ? tr("statusClosed") : tr("statusDraft")}</Pill>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3 text-sm">
              <Stat label={tr("turnover")} value={formatMoney(annual.turnover, c)} />
              <Stat label={tr("ptoi")} value={formatMoney(annual.ptoi, c)} />
              <Stat label={tr("vatPayable")} value={formatMoney(annual.vatPaid, c)} />
            </div>
          </Card>

          <Card title={tr("secPl")} hint={tr("entertainmentHint")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={tr("cogs")} hint={tr("purchasesHint")}>
                <MoneyInput disabled={locked} value={yearBooks.cogs} onChange={(n) => patch({ cogs: n })} />
              </Field>
              <div className="flex items-end">
                <Btn
                  disabled={locked}
                  onClick={() => {
                    patch({ cogs: purchases });
                    setNote(tr("suggestCogs"));
                  }}
                >
                  {tr("suggestCogs")}
                </Btn>
              </div>
              <Field label={tr("acctDep")}>
                <MoneyInput disabled={locked} value={yearBooks.accountingDep} onChange={(n) => patch({ accountingDep: n })} />
              </Field>
              <Field label={tr("lossCarry")} hint={tr("lossHint")}>
                <MoneyInput disabled={locked} value={yearBooks.lossCarry} onChange={(n) => patch({ lossCarry: n })} />
              </Field>
              <Field label={tr("otherAdd")}>
                <MoneyInput disabled={locked} value={yearBooks.otherAdd} onChange={(n) => patch({ otherAdd: n })} />
              </Field>
              <Field label={tr("otherDeduct")}>
                <MoneyInput disabled={locked} value={yearBooks.otherDeduct} onChange={(n) => patch({ otherDeduct: n })} />
              </Field>
              <Field label={tr("openingVat")}>
                <MoneyInput disabled={locked} value={yearBooks.openingVatCredit} onChange={(n) => patch({ openingVatCredit: n })} />
              </Field>
              {state.company.sector === "insurance" ? (
                <Field label={tr("premiums")} hint={tr("premiumsHint")}>
                  <MoneyInput
                    disabled={locked}
                    value={yearBooks.insurancePremiums ?? annual.turnover}
                    onChange={(n) => patch({ insurancePremiums: n })}
                  />
                </Field>
              ) : null}
            </div>
            {note ? <p className="mt-2 text-sm text-accent">{note}</p> : null}
            <div className="mt-4 space-y-2">
              {yearBooks.expenses.map((e) => (
                <div key={e.id} className="grid items-end gap-2 md:grid-cols-[1fr_8rem_8rem_auto]">
                  <select
                    className={inputCls + " w-full"}
                    disabled={locked}
                    value={EXPENSE_PRESETS.includes(e.category as (typeof EXPENSE_PRESETS)[number]) ? e.category : "other"}
                    onChange={(ev) =>
                      patch({
                        expenses: yearBooks.expenses.map((x) => (x.id === e.id ? { ...x, category: ev.target.value } : x)),
                      })
                    }
                  >
                    {EXPENSE_PRESETS.map((id) => (
                      <option key={id} value={id}>
                        {tr(`exp_${id}` as MsgKey)}
                      </option>
                    ))}
                  </select>
                  <MoneyInput
                    disabled={locked}
                    value={e.amount}
                    onChange={(n) => patch({ expenses: yearBooks.expenses.map((x) => (x.id === e.id ? { ...x, amount: n } : x)) })}
                  />
                  <select
                    className={inputCls + " w-full"}
                    disabled={locked}
                    value={e.deductible ? "y" : "n"}
                    onChange={(ev) =>
                      patch({
                        expenses: yearBooks.expenses.map((x) => (x.id === e.id ? { ...x, deductible: ev.target.value === "y" } : x)),
                      })
                    }
                  >
                    <option value="y">{tr("deductible")}</option>
                    <option value="n">{tr("no")}</option>
                  </select>
                  <Btn kind="danger" disabled={locked} onClick={() => patch({ expenses: yearBooks.expenses.filter((x) => x.id !== e.id) })}>
                    {tr("remove")}
                  </Btn>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn
                disabled={locked}
                onClick={() => patch({ expenses: [...yearBooks.expenses, { id: uid(), category: "other", amount: 0, deductible: true }] })}
              >
                {tr("addExpense")}
              </Btn>
              <Btn
                disabled={locked}
                onClick={() => {
                  const rest = yearBooks.expenses.filter((e) => e.category !== "salary");
                  patch({
                    expenses: [...rest, { id: uid(), category: "salary", amount: annual.grossPayroll, deductible: true }],
                  });
                  setNote(tr("salaryInserted"));
                }}
              >
                {tr("fillSalary")}
              </Btn>
            </div>
          </Card>

          <Card title={tr("secAssets")} hint={tr("depHint")}>
            <div className="space-y-3">
              {yearBooks.assets.map((a) => {
                const row = annual.assetRows.find((r) => r.id === a.id);
                return (
                  <div key={a.id} className="rounded-lg border border-line p-3">
                    <div className="grid gap-2 md:grid-cols-2">
                      <Field label={tr("assetName")}>
                        <input
                          className={inputCls + " w-full"}
                          disabled={locked}
                          value={a.name}
                          onChange={(e) => updateAsset(yearBooks.assets, a.id, { name: e.target.value }, patch)}
                        />
                      </Field>
                      <Field label={tr("assetClass")}>
                        <select
                          className={inputCls + " w-full"}
                          disabled={locked}
                          value={a.assetClass}
                          onChange={(e) =>
                            updateAsset(yearBooks.assets, a.id, { assetClass: Number(e.target.value) as Asset["assetClass"] }, patch)
                          }
                        >
                          <option value={1}>{tr("class1")}</option>
                          <option value={2}>{tr("class2")}</option>
                          <option value={3}>{tr("class3")}</option>
                          <option value={4}>{tr("class4")}</option>
                        </select>
                      </Field>
                      <Field label={tr("cost")}>
                        <MoneyInput disabled={locked} value={a.cost} onChange={(n) => updateAsset(yearBooks.assets, a.id, { cost: n }, patch)} />
                      </Field>
                      <Field label={tr("openingBook")}>
                        <MoneyInput
                          disabled={locked}
                          value={a.openingTaxBook}
                          onChange={(n) => updateAsset(yearBooks.assets, a.id, { openingTaxBook: n }, patch)}
                        />
                      </Field>
                      <Field label={tr("monthsUsed")}>
                        <input
                          className={inputCls + " w-full"}
                          disabled={locked}
                          inputMode="numeric"
                          value={a.months}
                          onChange={(e) =>
                            updateAsset(yearBooks.assets, a.id, { months: Math.min(12, Math.max(0, Number(e.target.value) || 0)) }, patch)
                          }
                        />
                      </Field>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>
                        {tr("depThisYear")} · {formatMoney(row?.dep ?? 0, c)}
                      </span>
                      <span className="text-muted">
                        {tr("closingBook")} · {formatMoney(row?.closing ?? 0, c)}
                      </span>
                      <Btn kind="danger" disabled={locked} onClick={() => patch({ assets: yearBooks.assets.filter((x) => x.id !== a.id) })}>
                        {tr("remove")}
                      </Btn>
                    </div>
                  </div>
                );
              })}
              <Btn
                disabled={locked}
                onClick={() =>
                  patch({
                    assets: [
                      ...yearBooks.assets,
                      { id: uid(), name: "", assetClass: 3, cost: 0, openingTaxBook: 0, months: 12 },
                    ],
                  })
                }
              >
                {tr("addAsset")}
              </Btn>
            </div>
          </Card>
        </div>

        <aside className="print-sheet xl:sticky xl:top-4">
          <section className="rounded-lg border border-line bg-surface p-4">
            <h2 className="mb-2 font-semibold">{tr("secTax")}</h2>
            <Line label={tr("accountingProfit")} amount={annual.accountingProfit} currency={c} rate={state.company.rate} />
            <Line label={tr("nonDeduct")} amount={annual.nonDeductible} currency={c} rate={state.company.rate} />
            <Line label={tr("acctDep")} amount={annual.accountingDep} currency={c} rate={state.company.rate} />
            <Line label={tr("depThisYear")} amount={-annual.taxDep} currency={c} rate={state.company.rate} tone="good" />
            <Line label={tr("taxable")} amount={annual.taxableIncome} currency={c} rate={state.company.rate} />
            {annual.currentLoss > 0 ? (
              <Line label={tr("currentLoss")} amount={annual.currentLoss} currency={c} rate={state.company.rate} />
            ) : null}
            <Line label={`${tr("toi")} · ${Math.round(annual.toiRate * 100)}%`} amount={annual.toi} currency={c} rate={state.company.rate} />
            <Line label={tr("minTax")} amount={annual.minTax} currency={c} rate={state.company.rate} />
            <p className="py-2 text-xs leading-relaxed text-muted">{annual.mtExempt ? tr("mtExempt") : tr("mtApplies")}</p>
            {state.company.sector === "qip" ? <p className="pb-2 text-xs text-muted">{tr("qipNote")}</p> : null}
            <Line label={tr("taxBefore")} amount={annual.taxBeforeCredit} currency={c} rate={state.company.rate} />
            <Line label={tr("ptoiCredit")} amount={annual.ptoi} currency={c} rate={state.company.rate} tone="good" />
            <div className="mt-3 rounded-lg bg-sunken px-3 py-3">
              <p className="text-xs text-muted">{annual.balance >= 0 ? tr("balanceDue") : tr("overpaid")}</p>
              <Dual amount={Math.abs(annual.balance)} currency={c} rate={state.company.rate} strong />
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <p className="text-sm font-medium">{tr("patent")}</p>
              <p className="nums text-lg font-semibold">{formatMoney(annual.patentKhr, "KHR")}</p>
              <p className="text-xs text-muted">{formatMoney(annual.patent, c)}</p>
              <label className="mt-2 flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-accent"
                  disabled={locked}
                  checked={yearBooks.halfPatent}
                  onChange={(e) => patch({ halfPatent: e.target.checked })}
                />
                <span>{tr("halfPatent")}</span>
              </label>
              <p className="mt-2 text-xs leading-relaxed text-muted">{tr("patentHint")}</p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">{tr("notLegal")}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-sunken px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="nums font-medium">{value}</p>
    </div>
  );
}

function updateAsset(
  assets: Asset[],
  id: string,
  p: Partial<Asset>,
  patch: (v: { assets: Asset[] }) => void,
) {
  patch({ assets: assets.map((a) => (a.id === id ? { ...a, ...p } : a)) });
}
