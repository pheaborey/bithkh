import { useState } from "react";
import { useBooks, useAnnual } from "@/lib/books";
import { applyImport, downloadBackup, downloadTemplate, exportWorksheet, parseWorkbook, readBackup, type ParsedImport } from "@/lib/excel";
import { Btn, Card } from "@/components/ui";

export function ExcelView() {
  const { state, tr, replaceAll } = useBooks();
  const { annual } = useAnnual(state.viewYear);
  const [parsed, setParsed] = useState<ParsedImport | null>(null);
  const [overwrite, setOverwrite] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function onFile(file: File) {
    setError("");
    setNote("");
    try {
      const buf = await file.arrayBuffer();
      const result = await parseWorkbook(buf);
      if (!result.rows && !result.staff && !result.expenseRows && !result.assetRows) {
        setParsed(null);
        setError(tr("badFile"));
        return;
      }
      setParsed(result);
    } catch {
      setParsed(null);
      setError(tr("badFile"));
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{tr("excel")}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">{tr("excelLead")}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={tr("downloadTpl")}>
          <div className="flex flex-col gap-2">
            <Btn kind="primary" onClick={() => void downloadTemplate()}>
              {tr("downloadTpl")}
            </Btn>
            <Btn
              onClick={() =>
                void exportWorksheet(
                  state,
                  state.viewYear,
                  annual.months.map((m) => ({
                    month: m.key,
                    turnover: m.turnover,
                    vat: m.vatPayable,
                    ptoi: m.ptoi,
                    wht: m.whtRemit,
                    salary: m.salaryTax,
                    fringe: m.fringeTax,
                    other: m.otherTax,
                    total: m.total,
                    status: state.months[m.key]?.status ?? "empty",
                  })),
                  [
                    ["turnover", annual.turnover],
                    ["accounting_profit", annual.accountingProfit],
                    ["taxable_income", annual.taxableIncome],
                    ["tax_on_income", annual.toi],
                    ["minimum_tax", annual.minTax],
                    ["prepayment_credit", annual.ptoi],
                    ["balance", annual.balance],
                    ["patent_khr", annual.patentKhr],
                  ],
                )
              }
            >
              {tr("exportReturn")}
            </Btn>
            <Btn onClick={() => downloadBackup(state)}>{tr("downloadBackup")}</Btn>
            <label className="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg bg-sunken px-3 text-sm font-medium">
              {tr("restoreBackup")}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const raw = readBackup(await file.text());
                  if (!raw) {
                    setError(tr("badBackup"));
                    return;
                  }
                  replaceAll({ ...raw, sample: false });
                  setNote(tr("restored"));
                  setError("");
                }}
              />
            </label>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">{tr("backupHint")}</p>
        </Card>
        <Card title={tr("upload")}>
          <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line bg-bg text-sm">
            {tr("drop")}
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void onFile(file);
              }}
            />
          </label>
          <label className="mt-3 flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 size-4 accent-accent" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
            {tr("overwrite")}
          </label>
          {parsed ? (
            <div className="mt-3 space-y-2">
              <p className="text-sm">
                {tr("parsed", {
                  months: parsed.monthKeys.length,
                  rows: parsed.rows,
                  staff: parsed.staff,
                  exp: parsed.expenseRows,
                  assets: parsed.assetRows,
                })}
              </p>
              <p className="text-xs text-muted">{parsed.monthKeys.join(", ")}</p>
              <Btn
                kind="primary"
                onClick={() => {
                  const { next, skipped } = applyImport(state, parsed, overwrite);
                  replaceAll(next);
                  setNote(skipped.length ? `${tr("applied")} ${tr("skipped", { list: skipped.join(", ") })}` : tr("applied"));
                  setParsed(null);
                }}
              >
                {tr("apply")}
              </Btn>
            </div>
          ) : null}
          {note ? <p className="mt-3 text-sm text-accent">{note}</p> : null}
          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        </Card>
      </div>
      <Card title={tr("howTitle")}>
        <div className="space-y-2 text-sm leading-relaxed text-muted">
          <p>{tr("howBody")}</p>
          <p>{tr("howPay")}</p>
          <p>{tr("howExp")}</p>
        </div>
      </Card>
    </div>
  );
}
