import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, badge, ACCOUNT_STATUS_STYLES, VERIFICATION_STYLES } from "@/lib/format";
import StatCard from "@/components/StatCard";
import {
  Gamepad2, BadgeCheck, CircleDollarSign, Wallet, Users, Percent, Package, AlertTriangle, ArrowRight,
} from "lucide-react";
import type { AccountProfitRow, SellerSummaryRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { count: totalAccounts },
    { count: availableAccounts },
    { count: verifiedAccounts },
    { count: unverifiedAccounts },
    accountsRes,
    profitRes,
    assignmentsRes,
    sellersRes,
    recentRes,
  ] = await Promise.all([
    supabase.from("accounts").select("id", { count: "exact", head: true }),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("status", "Available"),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("verification_status", "Verified"),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("verification_status", "Unverified"),
    supabase.from("accounts_safe").select("purchase_price, amount_paid"),
    supabase.from("account_profit").select("*"),
    supabase.from("assignments").select("customer_id, amount_received, assignment_date, status"),
    supabase.from("seller_summary").select("*"),
    supabase.from("accounts_safe").select("*").order("created_at", { ascending: false }).limit(5),
  ]);

  const accounts = accountsRes.data ?? [];
  const profits = (profitRes.data ?? []) as AccountProfitRow[];
  const assignments = assignmentsRes.data ?? [];
  const sellerSummaries = (sellersRes.data ?? []) as SellerSummaryRow[];
  const recent = recentRes.data ?? [];

  const purchaseCosts = accounts.reduce((s, a) => s + Number(a.purchase_price ?? 0), 0);
  const pendingToSellers = accounts.reduce((s, a) => s + Math.max(0, Number(a.purchase_price ?? 0) - Number(a.amount_paid ?? 0)), 0);
  const revenue = profits.reduce((s, p) => s + Number(p.revenue ?? 0), 0);
  const grossProfit = revenue - purchaseCosts;
  const activeCustomerIds = new Set(assignments.filter((a) => a.status === "Active").map((a) => a.customer_id).filter(Boolean));
  const activeAssignments = assignments.filter((a) => a.status === "Active").length;
  const totalReceived = assignments.reduce((s, a) => s + Number(a.amount_received ?? 0), 0);

  // Weekly revenue for the last 8 weeks (CSS bar chart)
  const now = new Date();
  const weeks: { label: string; total: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const end = new Date(now); end.setDate(now.getDate() - i * 7);
    const start = new Date(end); start.setDate(end.getDate() - 6);
    const total = assignments
      .filter((a) => {
        if (!a.assignment_date) return false;
        const d = new Date(a.assignment_date);
        return d >= new Date(start.setHours(0, 0, 0, 0)) && d <= new Date(end.setHours(23, 59, 59, 999));
      })
      .reduce((s, a) => s + Number(a.amount_received ?? 0), 0);
    weeks.push({ label: end.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), total });
  }
  const maxWeek = Math.max(1, ...weeks.map((w) => w.total));

  // Top games by revenue
  const gameMap = new Map<string, { revenue: number; profit: number; count: number }>();
  for (const p of profits) {
    const g = gameMap.get(p.game_name) ?? { revenue: 0, profit: 0, count: 0 };
    g.revenue += Number(p.revenue ?? 0);
    g.profit += Number(p.gross_profit ?? 0);
    g.count += 1;
    gameMap.set(p.game_name, g);
  }
  const topGames = [...gameMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 6);
  const maxTopGameRevenue = Math.max(1, ...topGames.map(([, v]) => v.revenue));

  const pendingSellers = sellerSummaries.filter((s) => Number(s.pending) > 0).sort((a, b) => Number(b.pending) - Number(a.pending)).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Command <span className="text-brand">Center</span></h1>
          <p className="text-xs text-muted">HeavenDigital · PlayStation Account Inventory — live figures from Supabase</p>
        </div>
        <Link href="/accounts/new" className="btn-primary">+ New Account Purchase</Link>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Accounts" value={String(totalAccounts ?? 0)} icon={Gamepad2} tone="brand" sub={`${availableAccounts ?? 0} available`} />
        <StatCard label="Verified" value={String(verifiedAccounts ?? 0)} icon={BadgeCheck} tone="good" sub={`${unverifiedAccounts ?? 0} awaiting verification`} />
        <StatCard label="Active Customers" value={String(activeCustomerIds.size)} icon={Users} sub={`${activeAssignments} active assignments`} />
        <StatCard label="Revenue" value={inr(revenue)} icon={CircleDollarSign} tone="good" sub={`Collected ${inr(totalReceived)} total`} />
        <StatCard label="Purchase Costs" value={inr(purchaseCosts)} icon={Wallet} tone="warn" sub={`Pending to sellers ${inr(pendingToSellers)}`} />
        <StatCard label="Gross Profit" value={inr(grossProfit)} icon={Percent} tone={grossProfit >= 0 ? "good" : "bad"} sub="Revenue − purchase costs" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Weekly revenue */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">Revenue — last 8 weeks</h2>
            <Link href="/export" className="text-xs font-semibold text-brand hover:underline">Export report →</Link>
          </div>
          <div className="flex h-44 items-end gap-2 sm:gap-3">
            {weeks.map((w, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div className="text-[10px] font-semibold text-zinc-500">{w.total > 0 ? inr(w.total).replace("₹", "₹") : ""}</div>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-branddark to-brand transition-all"
                  style={{ height: `${(w.total / maxWeek) * 100}%`, minHeight: w.total > 0 ? 4 : 2, opacity: w.total > 0 ? 1 : 0.25 }}
                  title={inr(w.total)}
                />
                <div className="whitespace-nowrap text-[9px] text-zinc-500">{w.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Pending seller payments */}
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">Pending to Sellers</h2>
            <span className="rounded-full bg-yellow-500/10 px-2 py-0.5 text-[11px] font-bold text-yellow-400">{inr(pendingToSellers)}</span>
          </div>
          {pendingSellers.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">All sellers are fully paid. 🎉</p>
          ) : (
            <ul className="divide-y divide-line">
              {pendingSellers.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/sellers/${s.id}`} className="block truncate text-sm font-semibold text-zinc-100 hover:text-white">{s.name}</Link>
                    <div className="text-[10px] text-muted">{s.account_count} account{s.account_count === 1 ? "" : "s"} · spent {inr(Number(s.total_spending))}</div>
                  </div>
                  <div className="text-sm font-bold text-yellow-400">{inr(Number(s.pending))}</div>
                </li>
              ))}
            </ul>
          )}
          {Number(pendingToSellers) > 0 && (
            <Link href="/sellers" className="mt-3 flex items-center justify-center gap-1 rounded-lg border border-yellow-900/50 bg-yellow-950/20 py-2 text-xs font-semibold text-yellow-400 hover:bg-yellow-950/40">
              Settle seller dues <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        {/* Top games by revenue */}
        <div className="card p-5 xl:col-span-2">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-zinc-300">Top Games by Revenue</h2>
          {topGames.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">No revenue yet. Assign an account to a customer to see this fill up.</p>
          ) : (
            <ul className="space-y-3">
              {topGames.map(([game, v]) => (
                <li key={game}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-zinc-200">{game}</span>
                    <span className="whitespace-nowrap text-muted">{inr(v.revenue)} · <span className={v.profit >= 0 ? "text-green-400" : "text-red-400"}>{inr(v.profit)}</span></span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-panel3">
                    <div className="h-full rounded-full bg-gradient-to-r from-branddark to-brand" style={{ width: `${(v.revenue / maxTopGameRevenue) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent purchases */}
        <div className="card overflow-hidden xl:col-span-3">
          <div className="flex items-center justify-between border-b border-line p-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">Latest Purchases</h2>
            <Link href="/accounts" className="text-xs font-semibold text-brand hover:underline">All accounts →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr><th className="th">Account</th><th className="th">Game</th><th className="th">Bought</th><th className="th">Status</th><th className="th">Verification</th></tr>
              </thead>
              <tbody>
                {recent.map((a) => (
                  <tr key={a.id} className="row">
                    <td className="td"><Link href={`/accounts/${a.id}`} className="font-mono text-xs font-bold text-brand hover:underline">{a.account_code}</Link></td>
                    <td className="td max-w-[180px] truncate">{a.game_name}</td>
                    <td className="td text-xs text-muted">{fmtDate(a.purchase_date)}</td>
                    <td className="td"><span className={badge(ACCOUNT_STATUS_STYLES, a.status)}>{a.status}</span></td>
                    <td className="td"><span className={badge(VERIFICATION_STYLES, a.verification_status)}>{a.verification_status}</span></td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr><td className="td py-8 text-center text-xs text-muted" colSpan={5}>No accounts yet. <Link href="/accounts/new" className="text-brand hover:underline">Add your first purchase →</Link></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Needs attention */}
      {(unverifiedAccounts ?? 0) > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-yellow-900/50 bg-yellow-950/20 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-500" />
          <div className="text-sm">
            <span className="font-bold text-yellow-400">{unverifiedAccounts} account{(unverifiedAccounts ?? 0) === 1 ? "" : "s"} pending verification.</span>
            <span className="text-yellow-200/70"> Log into each on your PlayStation, note the PSN profile name, then mark it Verified — search stays tied to the right account.</span>
            <Link href="/accounts?verification=Unverified" className="ml-2 font-semibold text-yellow-300 hover:underline">Review now →</Link>
          </div>
        </div>
      )}
    </div>
  );
}
