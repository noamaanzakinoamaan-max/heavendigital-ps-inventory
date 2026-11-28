import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, badge, ASSIGNMENT_STATUS_STYLES } from "@/lib/format";
import { ClipboardList, Filter, X } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const status = typeof sp.status === "string" ? sp.status : "";

  const supabase = await createClient();
  let query = supabase
    .from("assignments")
    .select("*, accounts(id, account_code, game_name, psn_profile_name)")
    .order("assignment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);
  if (status) query = query.eq("status", status);
  if (q) {
    const like = `%${q.replace(/[%_]/g, "")}%`;
    query = query.or(`customer_name.ilike.${like},whatsapp.ilike.${like},order_id.ilike.${like}`);
  }
  const { data, error } = await query;
  const rows = data ?? [];

  const total = rows.reduce((s, a) => s + Number(a.amount_received ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Assignments <span className="text-brand">Ledger</span></h1>
          <p className="text-xs text-muted">{rows.length} record{rows.length === 1 ? "" : "s"} · {inr(total)} collected in view</p>
        </div>
      </div>

      <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
        <div className="min-w-[220px] flex-1">
          <label className="label" htmlFor="q"><Filter className="mr-1 inline h-3 w-3" />Search assignments</label>
          <input id="q" name="q" defaultValue={q} className="input" placeholder="Customer, WhatsApp, order ID…" />
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status} className="input w-36">
            <option value="">All</option>
            {["Active","Refunded","Removed","Expired"].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-ghost">Apply</button>
        {(q || status) && <Link href="/assignments" className="btn-ghost text-muted"><X className="h-4 w-4" />Clear</Link>}
      </form>

      {error && <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-400">{error.message}</p>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead className="bg-panel2"><tr><th className="th">Date</th><th className="th">Account</th><th className="th">Customer</th><th className="th">WhatsApp</th><th className="th">Order ID</th><th className="th">Access</th><th className="th text-right">Received</th><th className="th">Status</th></tr></thead>
            <tbody>
              {rows.map((a) => {
                const acct = (a as unknown as { accounts?: { id?: string; account_code?: string; game_name?: string; psn_profile_name?: string | null } | null }).accounts;
                return (
                  <tr key={a.id} className="row">
                    <td className="td text-xs text-muted">{fmtDate(a.assignment_date)}</td>
                    <td className="td">
                      {acct?.id ? <Link href={`/accounts/${acct.id}`} className="font-mono text-xs font-bold text-brand hover:underline">{acct.account_code}</Link> : "—"}
                      <div className="max-w-[170px] truncate text-[10px] text-zinc-500">{acct?.game_name}{acct?.psn_profile_name ? ` · ${acct.psn_profile_name}` : ""}</div>
                    </td>
                    <td className="td font-semibold">{a.customer_name}</td>
                    <td className="td text-xs text-green-400">{a.whatsapp ?? "—"}</td>
                    <td className="td font-mono text-[10px] text-sky-300">{a.order_id ? `#${a.order_id}` : "—"}</td>
                    <td className="td text-xs">{a.access_type}</td>
                    <td className="td text-right font-mono text-xs">{inr(Number(a.amount_received))}</td>
                    <td className="td"><span className={badge(ASSIGNMENT_STATUS_STYLES, a.status)}>{a.status}</span></td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={8} className="td py-12 text-center">
                  <ClipboardList className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
                  <p className="text-sm text-muted">{q || status ? "No assignments match." : "No assignments yet — open an account and assign your first customer."}</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
