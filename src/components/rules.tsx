import { useBooks } from "@/lib/books";
import { Card } from "@/components/ui";

export function Rules() {
  const { tr } = useBooks();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{tr("rules")}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted">{tr("rulesLead")}</p>
      </div>
      <Card title={tr("rSmall")}>
        <p className="text-sm leading-relaxed">{tr("smallBody")}</p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={tr("rMonthly")}>
          <Table
            rows={[
              ["VAT / អតប", "10%", tr("sales10")],
              ["VAT export", "0%", tr("sales0")],
              [tr("ptoi"), "1%", tr("hintExVat")],
              [tr("whtService"), "15%", ""],
              [tr("whtRoyalty"), "15%", ""],
              [tr("whtInterest"), "15%", ""],
              [tr("whtRent"), "10%", ""],
              [tr("whtNrService"), "14%", ""],
            ]}
          />
        </Card>
        <Card title={tr("rSalary")}>
          <Table
            rows={[
              [tr("band0"), "0%", ""],
              [tr("band5"), "5%", ""],
              [tr("band10"), "10%", ""],
              [tr("band15"), "15%", ""],
              [tr("band20"), "20%", ""],
            ]}
          />
          <p className="mt-3 text-sm leading-relaxed text-muted">{tr("allowanceNote")}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{tr("rSalaryNr")}</p>
        </Card>
        <Card title={tr("rDep")}>
          <Table
            rows={[
              [tr("class1"), "5%", ""],
              [tr("class2"), "50%", ""],
              [tr("class3"), "25%", ""],
              [tr("class4"), "20%", ""],
            ]}
          />
          <p className="mt-3 text-sm leading-relaxed text-muted">{tr("depHint")}</p>
        </Card>
        <Card title={tr("rPatent")}>
          <Table
            rows={[
              [tr("classSmall"), "400,000 ៛", ""],
              [tr("classMedium"), "1,200,000 ៛", ""],
              [tr("classLarge"), "3,000,000 ៛", ""],
              [tr("classLarge10"), "5,000,000 ៛", ""],
            ]}
          />
          <p className="mt-3 text-sm leading-relaxed text-muted">{tr("classHint")}</p>
        </Card>
      </div>
      <Card title={tr("rDeadline")}>
        <ul className="space-y-2 text-sm leading-relaxed">
          <li>{tr("d20")}</li>
          <li>{tr("d25")}</li>
          <li>{tr("dAnnual")}</li>
        </ul>
      </Card>
      <Card title={tr("rPenalty")}>
        <p className="text-sm leading-relaxed">{tr("penaltyBody")}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{tr("nssf")}</p>
      </Card>
      <Card title={tr("rAnnual")}>
        <p className="text-sm leading-relaxed">{tr("src7")}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{tr("lossHint")}</p>
      </Card>
      <Card title={tr("rSources")}>
        <ul className="space-y-2 text-sm leading-relaxed text-muted">
          <li>{tr("src1")}</li>
          <li>{tr("src2")}</li>
          <li>{tr("src3")}</li>
          <li>{tr("src4")}</li>
          <li>{tr("src5")}</li>
          <li>{tr("src6")}</li>
        </ul>
      </Card>
    </div>
  );
}

function Table({ rows }: { rows: [string, string, string][] }) {
  return (
    <table className="w-full text-sm">
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-line last:border-0">
            <td className="py-2 pr-3">{r[0]}</td>
            <td className="nums py-2 text-right font-medium">{r[1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
