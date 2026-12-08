import { useBooks } from "@/lib/books";
import { monthName } from "@/lib/i18n";
import type { Activity, Currency, Entity, Sector, TaxpayerClass } from "@/lib/tax-engine";
import { Btn, Card, Field, inputCls } from "@/components/ui";

export function CompanyView() {
  const { state, tr, patchCompany, clearAll, loadSample } = useBooks();
  const c = state.company;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{tr("company")}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">{tr("savedHere")}</p>
      </div>
      <Card title={tr("company")}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={tr("nameKh")}>
            <input className={inputCls + " w-full"} value={c.nameKh} onChange={(e) => patchCompany({ nameKh: e.target.value })} />
          </Field>
          <Field label={tr("nameEn")}>
            <input className={inputCls + " w-full"} value={c.nameEn} onChange={(e) => patchCompany({ nameEn: e.target.value })} />
          </Field>
          <Field label={tr("tin")}>
            <input className={inputCls + " w-full"} value={c.tin} onChange={(e) => patchCompany({ tin: e.target.value })} />
          </Field>
          <Field label={tr("address")}>
            <input className={inputCls + " w-full"} value={c.address} onChange={(e) => patchCompany({ address: e.target.value })} />
          </Field>
          <Field label={tr("entity")} hint={tr("classHint")}>
            <select className={inputCls + " w-full"} value={c.entity} onChange={(e) => patchCompany({ entity: e.target.value as Entity })}>
              <option value="sole">{tr("entitySole")}</option>
              <option value="company">{tr("entityCo")}</option>
              <option value="branch">{tr("entityBranch")}</option>
              <option value="qip">{tr("entityQip")}</option>
            </select>
          </Field>
          <Field label={tr("taxpayerClass")}>
            <select
              className={inputCls + " w-full"}
              value={c.taxpayerClass}
              onChange={(e) => patchCompany({ taxpayerClass: e.target.value as TaxpayerClass })}
            >
              <option value="small">{tr("classSmall")}</option>
              <option value="medium">{tr("classMedium")}</option>
              <option value="large">{tr("classLarge")}</option>
              <option value="large10b">{tr("classLarge10")}</option>
            </select>
          </Field>
          <Field label={tr("activity")}>
            <select className={inputCls + " w-full"} value={c.activity} onChange={(e) => patchCompany({ activity: e.target.value as Activity })}>
              <option value="trade">{tr("actTrade")}</option>
              <option value="service">{tr("actService")}</option>
              <option value="agriculture">{tr("actAgri")}</option>
              <option value="industry">{tr("actInd")}</option>
            </select>
          </Field>
          <Field label={tr("sector")}>
            <select className={inputCls + " w-full"} value={c.sector} onChange={(e) => patchCompany({ sector: e.target.value as Sector })}>
              <option value="standard">{tr("sectorStd")}</option>
              <option value="insurance">{tr("sectorIns")}</option>
              <option value="resources">{tr("sectorRes")}</option>
              <option value="qip">{tr("sectorQip")}</option>
            </select>
          </Field>
          <Field label={tr("currency")}>
            <select className={inputCls + " w-full"} value={c.currency} onChange={(e) => patchCompany({ currency: e.target.value as Currency })}>
              <option value="USD">USD</option>
              <option value="KHR">KHR</option>
            </select>
          </Field>
          <Field label={tr("rate")} hint={tr("rateHint")}>
            <input
              className={inputCls + " w-full"}
              inputMode="decimal"
              value={c.rate}
              onChange={(e) => patchCompany({ rate: Number(e.target.value) || 0 })}
            />
          </Field>
          <Field label={tr("fyEnd")}>
            <select
              className={inputCls + " w-full"}
              value={c.fyEndMonth}
              onChange={(e) => patchCompany({ fyEndMonth: Number(e.target.value) })}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {monthName(state.lang, i + 1)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr("locations")}>
            <input
              className={inputCls + " w-full"}
              inputMode="numeric"
              value={c.locations}
              onChange={(e) => patchCompany({ locations: Math.max(1, Number(e.target.value) || 1) })}
            />
          </Field>
        </div>
        <label className="mt-4 flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-accent"
            checked={c.audited}
            onChange={(e) => patchCompany({ audited: e.target.checked })}
          />
          <span>
            <span className="font-medium">{tr("audited")}</span>
            <span className="mt-1 block text-muted">{tr("auditedHint")}</span>
          </span>
        </label>
      </Card>
      <div className="no-print flex flex-wrap gap-2">
        <Btn onClick={() => loadSample()}>{tr("loadSample")}</Btn>
        <Btn
          kind="danger"
          onClick={() => {
            if (window.confirm(tr("clearConfirm"))) clearAll();
          }}
        >
          {tr("clearBooks")}
        </Btn>
      </div>
    </div>
  );
}
