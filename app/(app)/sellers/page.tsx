import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import AddSellerForm from "@/components/AddSellerForm";
import { Truck, ArrowRight } from "lucide-react";
import type { SellerSummaryRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SellersPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("seller_summary").select("*").order("pending", { ascending: false });
  const sellers = (data ?? []) as SellerSummaryRow[];

  const totals = sellers.reduce(
    (acc, s) => ({
      spending: acc.spending + Number(s.total_spending ?? 0),
      paid: acc.paid + Number(s.total_paid ?? 0),
      pending: acc.pending + Number(s.pending ?? 0),
      accounts: acc.accounts + Number(s.account_count ?? 0),
    }),
    { spending: 0, paid: 0, pending: 0, accounts: 0 }
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Sellers & <span className="text-brand">Purchases</span></h1>
          <p className="text-xs text-muted">{sellers.length} seller{sellers.length === 1 ? "" : "s"} · {totals.accounts} accounts bought · pending dues {inr(totals.pending)}</p>
        </div>
        <AddSellerForm />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Total Spending</div><div className="mt-1 text-lg font-extrabold">{inr(totals.spending)}</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Total Paid</div><div className="mt-1 text-lg font-extrabold text-green-400">{inr(totals.paid)}</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Pending Dues</div><div className="mt-1 text-lg font-extrabold text-yellow-400">{inr(totals.pending)}</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Avg / Account</div><div className="mt-1 text-lg font-extrabold">{inr(totals.accounts ? totals.spending / totals.accounts : 0)}</div></div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-panel2">
              <tr><th className="th">Seller</th><th className="th">Contact</th><th className="th text-right">Accounts</th><th className="th text-right">Spending</th><th className="th text-right">Paid</th><th className="th text-right">Pending</th><th className="th"></th></tr>
            </thead>
            <tbody>
              {sellers.map((s) => (
                <tr key={s.id} className="row">
                  <td className="td font-semibold">{s.name}</td>
                  <td className="td text-xs text-muted">{s.contact ?? "—"}</td>
                  <td className="td text-right">{s.account_count}</td>
                  <td className="td text-right font-mono text-xs">{inr(Number(s.total_spending))}</td>
                  <td className="td text-right font-mono text-xs text-green-400">{inr(Number(s.total_paid))}</td>
                  <td className={`td text-right font-mono text-xs font-bold ${Number(s.pending) > 0 ? "text-yellow-400" : "text-green-400"}`}>{inr(Number(s.pending))}</td>
                  <td className="td text-right"><Link href={`/sellers/${s.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">Open <ArrowRight className="h-3 w-3" /></Link></td>
                </tr>
              ))}
              {sellers.length === 0 && (
                <tr><td colSpan={7} className="td py-12 text-center">
                  <Truck className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
                  <p className="text-sm text-muted">No sellers yet — sellers are auto-created when you add an account purchase, or add one directly.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
