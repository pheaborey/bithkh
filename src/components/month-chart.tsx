import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { Tr } from "@/components/ui";

export interface ChartRow {
  name: string;
  vat: number;
  ptoi: number;
  wht: number;
  salary: number;
  other: number;
}

export function MonthChart({ data, tr }: { data: ChartRow[]; tr: Tr }) {
  return (
    <div className="h-52 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barCategoryGap="28%">
          <XAxis dataKey="name" tick={{ fill: "var(--c-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: "var(--c-sunken)" }}
            contentStyle={{
              background: "var(--c-surface)",
              border: "1px solid var(--c-line)",
              borderRadius: 8,
              color: "var(--c-fg)",
              fontSize: 12,
            }}
          />
          <Bar dataKey="vat" stackId="a" fill="var(--c-accent)" name={tr("chartVat")} />
          <Bar dataKey="ptoi" stackId="a" fill="var(--c-warn)" name={tr("chartPtoi")} />
          <Bar dataKey="wht" stackId="a" fill="var(--c-muted)" name={tr("chartWht")} />
          <Bar dataKey="salary" stackId="a" fill="var(--c-fg)" name={tr("chartTos")} />
          <Bar dataKey="other" stackId="a" fill="var(--c-line)" name={tr("chartOther")} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
