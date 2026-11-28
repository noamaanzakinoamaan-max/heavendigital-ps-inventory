export const INR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export const inr = (n: number | null | undefined) => INR.format(Number(n ?? 0));

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const fmtDateTime = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) + " " + new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—";

export const titleCase = (s: string | null | undefined) =>
  (s ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const VERIFICATION_STYLES: Record<string, string> = {
  Verified: "bg-green-500/10 text-green-400 border-green-500/30",
  Unverified: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  Failed: "bg-red-500/10 text-red-400 border-red-500/30",
};

export const ACCOUNT_STATUS_STYLES: Record<string, string> = {
  Available: "bg-green-500/10 text-green-400 border-green-500/30",
  Partial: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  "Sold Out": "bg-purple-500/10 text-purple-400 border-purple-500/30",
  Locked: "bg-orange-500/10 text-orange-400 border-orange-500/30",
  Banned: "bg-red-500/10 text-red-400 border-red-500/30",
  Refunded: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
};

export const ASSIGNMENT_STATUS_STYLES: Record<string, string> = {
  Active: "bg-green-500/10 text-green-400 border-green-500/30",
  Refunded: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  Removed: "bg-red-500/10 text-red-400 border-red-500/30",
  Expired: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
};

export const badge = (map: Record<string, string>, value: string | null | undefined) =>
  `inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
    (value && map[value]) || "bg-zinc-500/10 text-zinc-400 border-zinc-500/30"
  }`;
