import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { formatMoney, type MsgKey } from "@/lib/i18n";
import type { Currency } from "@/lib/tax-engine";

export const inputCls =
  "nums h-11 rounded-lg border border-line bg-bg px-3 text-sm text-fg outline-none transition-colors duration-200 placeholder:text-muted focus:border-accent disabled:opacity-60";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs leading-relaxed text-muted">{hint}</span> : null}
    </label>
  );
}

export function MoneyInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState<string | null>(null);
  const shown = text !== null ? text : value ? String(value) : "";
  return (
    <input
      inputMode="decimal"
      disabled={disabled}
      className={inputCls + " w-full"}
      placeholder="0"
      value={shown}
      onFocus={() => setText(value ? String(value) : "")}
      onBlur={() => setText(null)}
      onChange={(e) => {
        const raw = e.target.value.replace(/,/g, "");
        setText(raw);
        if (raw.trim() === "" || raw === "-" || raw === ".") {
          onChange(0);
          return;
        }
        const n = Number(raw);
        if (Number.isFinite(n)) onChange(n);
      }}
    />
  );
}

export function Btn({
  kind = "ghost",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "ghost" | "danger" }) {
  const look =
    kind === "primary"
      ? "bg-accent text-accent-fg hover:opacity-90"
      : kind === "danger"
        ? "bg-transparent text-danger hover:bg-sunken"
        : "bg-sunken text-fg hover:opacity-90";
  return (
    <button
      {...props}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-opacity duration-200 disabled:opacity-50 ${look} ${className}`}
    />
  );
}

export function Card({
  title,
  kicker,
  hint,
  children,
  action,
}: {
  title: string;
  kicker?: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="print-sheet rounded-lg border border-line bg-surface p-4 md:p-5">
      <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          {kicker ? <p className="text-xs font-medium text-muted">{kicker}</p> : null}
          <h2 className="text-base font-semibold">{title}</h2>
        </div>
        {action}
      </header>
      {hint ? <p className="mb-3 text-sm leading-relaxed text-muted">{hint}</p> : null}
      {children}
    </section>
  );
}

export function Dual({
  amount,
  currency,
  rate,
  strong = false,
}: {
  amount: number;
  currency: Currency;
  rate: number;
  strong?: boolean;
}) {
  const other = currency === "USD" ? formatMoney(amount * (rate || 0), "KHR") : formatMoney(rate ? amount / rate : 0, "USD");
  return (
    <span className="nums inline-flex flex-wrap items-baseline gap-x-2">
      <span className={strong ? "text-lg font-semibold" : "font-medium"}>{formatMoney(amount, currency)}</span>
      <span className="text-xs text-muted">{other}</span>
    </span>
  );
}

export function Line({
  label,
  amount,
  currency,
  rate,
  tone = "plain",
}: {
  label: string;
  amount: number;
  currency: Currency;
  rate: number;
  tone?: "plain" | "due" | "good";
}) {
  const color = tone === "due" ? "text-danger" : tone === "good" ? "text-accent" : "text-fg";
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 last:border-0">
      <span className="text-sm text-muted">{label}</span>
      <span className={`text-right ${color}`}>
        <Dual amount={amount} currency={currency} rate={rate} />
      </span>
    </div>
  );
}

export function Pill({ children, tone = "sunken" }: { children: ReactNode; tone?: "sunken" | "accent" | "warn" | "danger" }) {
  const look =
    tone === "accent"
      ? "bg-accent text-accent-fg"
      : tone === "warn"
        ? "bg-sunken text-warn"
        : tone === "danger"
          ? "bg-sunken text-danger"
          : "bg-sunken text-fg";
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${look}`}>{children}</span>;
}

export type Tr = (key: MsgKey, vars?: Record<string, string | number>) => string;
