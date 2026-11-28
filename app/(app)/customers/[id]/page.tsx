import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, badge, ASSIGNMENT_STATUS_STYLES } from "@/lib/format";
import CustomerEditForm from "@/components/CustomerEditForm";
import { ChevronLeft, MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: customer }, { data: assignments }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).single(),
    supabase
      .from("assignments")
      .select("*, accounts(id, account_code, game_name, psn_profile_name)")
      .eq("customer_id", id)
      .order("assignment_date", { ascending: false }),
  ]);
  if (!customer) notFound();

  const rows = assignments ?? [];
  const total = rows.reduce((s, a) => s + Number(a.amount_received ?? 0), 0);
  const active = rows.filter((a) => a.status === "Active").length;
  const waDigits = (customer.whatsapp ?? "").replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-start gap-3">
        <Link href="/customers" className="mt-1 rounded-lg border border-line p-2 text-zinc-400 hover:text-white"><ChevronLeft className="h-4 w-4" /></Link>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">{customer.name}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted">
            {waDigits && (
              <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-green-400 hover:underline"><MessageCircle className="h-3.5 w-3.5" />{customer.whatsapp}</a>
            )}
            <span>{rows.length} assignment{rows.length === 1 ? "" : "s"} · {active} active · paid {inr(total)}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <CustomerEditForm customer={customer} />
        </div>
        <div className="card overflow-hidden lg:col-span-3">
          <div className="border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300">Assignment History ({rows.length})</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-panel2"><tr><th className="th">Date</th><th className="th">Account / Game</th><th className="th">Order</th><th className="th text-right">Paid</th><th className="th">Status</th></tr></thead>
              <tbody>
                {rows.map((a) => {
                  const acct = (a as unknown as { accounts?: { id?: string; account_code?: string; game_name?: string; psn_profile_name?: string | null } | null }).accounts;
                  return (
                    <tr key={a.id} className="row">
                      <td className="td text-xs text-muted">{fmtDate(a.assignment_date)}</td>
                      <td className="td">
                        {acct?.account_code ? (
                          <Link href={`/accounts/${acct.id}`} className="font-mono text-xs font-bold text-brand hover:underline">{acct.account_code}</Link>
                        ) : <span className="text-xs text-muted">deleted account</span>}
                        <div className="max-w-[180px] truncate text-[10px] text-zinc-500">{acct?.game_name}{acct?.psn_profile_name ? ` · ${acct.psn_profile_name}` : ""}</div>
                      </td>
                      <td className="td font-mono text-[10px] text-sky-300">{a.order_id ? `#${a.order_id}` : "—"}</td>
                      <td className="td text-right font-mono text-xs">{inr(Number(a.amount_received))}</td>
                      <td className="td"><span className={badge(ASSIGNMENT_STATUS_STYLES, a.status)}>{a.status}</span></td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={5} className="td py-10 text-center text-xs text-muted">No assignments yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
