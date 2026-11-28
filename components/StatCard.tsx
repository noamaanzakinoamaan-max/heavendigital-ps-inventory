import { type LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

export default function StatCard({
  label, value, sub, icon: Icon, tone = "neutral",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  tone?: "neutral" | "good" | "bad" | "warn" | "brand";
}) {
  const toneCls = {
    neutral: "text-zinc-100",
    good: "text-green-400",
    bad: "text-red-400",
    warn: "text-yellow-400",
    brand: "text-white",
  }[tone];
  const iconCls = {
    neutral: "bg-panel3 text-zinc-300",
    good: "bg-green-500/10 text-green-400",
    bad: "bg-red-500/10 text-red-400",
    warn: "bg-yellow-500/10 text-yellow-400",
    brand: "bg-brand/20 text-brand",
  }[tone];
  const positive = tone === "good";
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconCls}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className={`mt-2 text-2xl font-extrabold tracking-tight ${toneCls}`}>{value}</div>
      {sub && (
        <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
          {tone === "good" ? <TrendingUp className="h-3 w-3 text-green-500" /> : tone === "bad" ? <TrendingDown className="h-3 w-3 text-red-500" /> : null}
          {sub}
        </div>
      )}
    </div>
  );
}
