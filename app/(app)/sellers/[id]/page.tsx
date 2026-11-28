import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, fmtDateTime, badge, ACCOUNT_STATUS_STYLES } from "@/lib/format";
import RecordPaymentForm from "@/components/RecordPaymentForm";
import { ChevronLeft, Truck, Wallet, CircleDollarSign, Percent } from "lucide-react";
import type { AccountSafeRow, AccountProfitRow, PaymentRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SellerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: seller }, { data: accounts }, { data: payments }] = await Promise.all([
    supabase.from("sellers").select("*").eq("id", id).single(),
    supabase.from("accounts_safe").select("*").eq("seller_id", id).order("purchase_date", { ascending: false }),
    supabase.from("payments").select("*").eq("seller_id", id).order("created_at", { ascending: false }),
  ]);
  if (!seller) notFound();

  const rows = (accounts ?? []) as AccountSafeRow[];
  const acctIds = rows.map((r) => r.id);
  const { data: profits } = acctIds.length
    ? await supabase.from("account_profit").select("*").in("id", acctIds)
    : { data: [] };
  const profitRows = (profits ?? []) as AccountProfitRow[];
  const profitMap = new Map(profitRows.map((p) => [p.id, p]));
  const paymentRows = (payments ?? []) as PaymentRow[];

  const spending = rows.reduce((s, a) => s + Number(a.purchase_price ?? 0), 0);
  const paid = rows.reduce((s, a) => s + Number(a.amount_paid ?? 0), 0);
  const revenue = profitRows.reduce((s, p) => s + Number(p.revenue ?? 0), 0);
  const grossProfit = profitRows.reduce((s, p) => s + Number(p.gross_profit ?? 0), 0);
  const pending = spending - paid;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-start gap-3">
        <Link href="/sellers" className="mt-1 rounded-lg border border-line p-2 text-zinc-400 hover:text-white"><ChevronLeft className="h-4 w-4" /></Link>
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-white"><Truck className="h-6 w-6 text-brand" />{seller.name}</h1>
          <p className="text-xs text-muted">{seller.contact ?? "no contact"}{seller.email ? ` · ${seller.email}` : ""}{seller.notes ? ` · ${seller.notes}` : ""}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-inner p-3"><div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted"><Wallet className="h-3 w-3" />Spending</div><div className="mt-1 text-lg font-extrabold">{inr(spending)}</div><div className="text-[10px] text-yellow-500">{inr(pending)} pending</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Revenue Generated</div><div className="mt-1 text-lg font-extrabold text-green-400">{inr(revenue)}</div><div className="text-[10px] text-muted">from {rows.length} account{rows.length === 1 ? "" : "s"}</div></div>
        <div className="card-inner p-3"><div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted"><Percent className="h-3 w-3" />Gross Profit</div><div className={`mt-1 text-lg font-extrabold ${grossProfit >= 0 ? "text-green-400" : "text-red-400"}`}>{inr(grossProfit)}</div><div className="text-[10px] text-muted">after purchase costs</div></div>
        <div className="card-inner p-3"><div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted"><CircleDollarSign className="h-3 w-3" />Paid to Seller</div><div className="mt-1 text-lg font-extrabold">{inr(paid)}</div><div className="text-[10px] text-muted">{paymentRows.length} payment record{paymentRows.length === 1 ? "" : "s"}</div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Purchase history */}
        <div className="card overflow-hidden lg:col-span-3">
          <div className="border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300">Purchase History ({rows.length})</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-panel2"><tr><th className="th">Account</th><th className="th">Game</th><th className="th">Bought</th><th className="th text-right">Price</th><th className="th text-right">Profit</th><th className="th">Status</th></tr></thead>
              <tbody>
                {rows.map((a) => {
                  const p = profitMap.get(a.id);
                  return (
                    <tr key={a.id} className="row">
                      <td className="td"><Link href={`/accounts/${a.id}`} className="font-mono text-xs font-bold text-brand hover:underline">{a.account_code}</Link></td>
                      <td className="td max-w-[160px] truncate">{a.game_name}</td>
                      <td className="td text-xs text-muted">{fmtDate(a.purchase_date)}</td>
                      <td className="td text-right font-mono text-xs">{inr(Number(a.purchase_price))}</td>
                      <td className={`td text-right font-mono text-xs font-bold ${Number(p?.gross_profit ?? 0) >= 0 ? "text-green-400" : "text-red-400"}`}>{inr(Number(p?.gross_profit ?? 0))}</td>
                      <td className="td"><span className={badge(ACCOUNT_STATUS_STYLES, a.status)}>{a.status}</span></td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={6} className="td py-8 text-center text-xs text-muted">No purchases from this seller yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payments */}
        <div className="space-y-4 lg:col-span-2">
          <RecordPaymentForm sellerId={seller.id} accounts={rows.map((a) => ({ id: a.id, account_code: a.account_code, game_name: a.game_name, purchase_price: Number(a.purchase_price) }))} />
          <div className="card p-4">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">Payment History</h3>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {paymentRows.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-panel2 px-3 py-2 text-xs">
                  <div>
                    <span className={`font-bold ${p.status === "Paid" ? "text-green-400" : p.status === "Partial" ? "text-yellow-400" : "text-red-400"}`}>{p.status}</span>
                    <span className="ml-2 text-muted">{fmtDateTime(p.created_at)}{p.paid_at ? ` · paid ${fmtDate(p.paid_at)}` : ""}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold">{inr(Number(p.paid))}</div>
                    <div className="text-[9px] text-zinc-500">of {inr(Number(p.amount))}</div>
                  </div>
                </div>
              ))}
              {paymentRows.length === 0 && <p className="py-4 text-center text-[11px] text-muted">No payment records yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
