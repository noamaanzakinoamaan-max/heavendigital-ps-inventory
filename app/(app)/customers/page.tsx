import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import { UserRound, Filter, X } from "lucide-react";
import type { CustomerRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();

  const supabase = await createClient();
  let query = supabase.from("customers").select("*").order("created_at", { ascending: false }).limit(300);
  if (q) {
    const like = `%${q.replace(/[%_]/g, "")}%`;
    query = query.or(`name.ilike.${like},whatsapp.ilike.${like},email.ilike.${like}`);
  }
  const { data: customers } = await query;
  const rows = (customers ?? []) as CustomerRow[];

  // aggregate assignment stats per customer
  const { data: assignments } = await supabase.from("assignments").select("customer_id, amount_received, status");
  const stats = new Map<string, { total: number; active: number; spent: number }>();
  for (const a of assignments ?? []) {
    if (!a.customer_id) continue;
    const s = stats.get(a.customer_id) ?? { total: 0, active: 0, spent: 0 };
    s.total += 1;
    if (a.status === "Active") s.active += 1;
    s.spent += Number(a.amount_received ?? 0);
    stats.set(a.customer_id, s);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Customers</h1>
          <p className="text-xs text-muted">{rows.length} customer record{rows.length === 1 ? "" : "s"}</p>
        </div>
      </div>

      <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
        <div className="min-w-[220px] flex-1">
          <label className="label" htmlFor="q"><Filter className="mr-1 inline h-3 w-3" />Search customers</label>
          <input id="q" name="q" defaultValue={q} className="input" placeholder="Name, WhatsApp, email…" />
        </div>
        <button type="submit" className="btn-ghost">Apply</button>
        {q && <Link href="/customers" className="btn-ghost text-muted"><X className="h-4 w-4" />Clear</Link>}
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="bg-panel2"><tr><th className="th">Customer</th><th className="th">WhatsApp</th><th className="th text-right">Assignments</th><th className="th text-right">Active</th><th className="th text-right">Total Paid</th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const s = stats.get(c.id) ?? { total: 0, active: 0, spent: 0 };
                return (
                  <tr key={c.id} className="row">
                    <td className="td"><Link href={`/customers/${c.id}`} className="font-semibold text-zinc-100 hover:text-white hover:underline">{c.name}</Link>{c.email && <div className="text-[10px] text-muted">{c.email}</div>}</td>
                    <td className="td text-xs text-green-400">{c.whatsapp ?? "—"}</td>
                    <td className="td text-right">{s.total}</td>
                    <td className="td text-right text-sky-400">{s.active}</td>
                    <td className="td text-right font-mono text-xs">{inr(s.spent)}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={5} className="td py-12 text-center">
                  <UserRound className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
                  <p className="text-sm text-muted">{q ? "No customers match." : "Customers appear here automatically when you assign an account to them."}</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
