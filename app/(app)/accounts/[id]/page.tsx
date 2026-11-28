import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, fmtDateTime, badge, ACCOUNT_STATUS_STYLES, VERIFICATION_STYLES, ASSIGNMENT_STATUS_STYLES } from "@/lib/format";
import PasswordReveal from "@/components/PasswordReveal";
import VerifyProfile from "@/components/VerifyProfile";
import AssignmentForm from "@/components/AssignmentForm";
import AssignmentActions from "@/components/AssignmentActions";
import {
  ChevronLeft, Pencil, Gamepad2, Truck, CircleDollarSign, Users, StickyNote, KeyRound,
} from "lucide-react";
import type { AssignmentRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AccountDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: a }, { data: assignments }, { data: profit }] = await Promise.all([
    supabase.from("accounts_safe").select("*").eq("id", id).single(),
    supabase.from("assignments").select("*").eq("account_id", id).order("assignment_date", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("account_profit").select("revenue, gross_profit, assignment_count").eq("id", id).maybeSingle(),
  ]);
  if (!a) notFound();

  const rows = (assignments ?? []) as AssignmentRow[];
  const active = rows.filter((r) => r.status === "Active");
  const revenue = Number(profit?.revenue ?? 0);
  const grossProfit = Number(profit?.gross_profit ?? revenue - Number(a.purchase_price));
  const amountPaid = Number(a.amount_paid ?? 0);
  const purchasePrice = Number(a.purchase_price ?? 0);
  const pendingSeller = Math.max(0, purchasePrice - amountPaid);

  const whatsappLink = (wa: string | null) => {
    if (!wa) return null;
    const digits = wa.replace(/\D/g, "");
    return `https://wa.me/${digits}`;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Link href="/accounts" className="mt-1 rounded-lg border border-line p-2 text-zinc-400 hover:text-white"><ChevronLeft className="h-4 w-4" /></Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-black tracking-tight text-brand">{a.account_code}</h1>
              <span className={badge(ACCOUNT_STATUS_STYLES, a.status)}>{a.status}</span>
              <span className={badge(VERIFICATION_STYLES, a.verification_status)}>{a.verification_status}</span>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-zinc-200">{a.game_name}{a.game_code ? <span className="ml-2 font-mono text-xs text-zinc-500">{a.game_code}</span> : null}</p>
            <p className="text-[11px] text-muted">{a.console} · {a.access_type} access · added {fmtDateTime(a.created_at)}</p>
          </div>
        </div>
        <Link href={`/accounts/${a.id}/edit`} className="btn-ghost"><Pencil className="h-4 w-4" /> Edit Account</Link>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Purchase Price</div><div className="mt-1 text-lg font-extrabold">{inr(purchasePrice)}</div><div className="text-[10px] text-yellow-500">{pendingSeller > 0 ? `${inr(pendingSeller)} unpaid to seller` : "Seller fully paid"}</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Revenue</div><div className="mt-1 text-lg font-extrabold text-green-400">{inr(revenue)}</div><div className="text-[10px] text-muted">{rows.length} assignment{rows.length === 1 ? "" : "s"} total</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Gross Profit</div><div className={`mt-1 text-lg font-extrabold ${grossProfit >= 0 ? "text-green-400" : "text-red-400"}`}>{inr(grossProfit)}</div><div className="text-[10px] text-muted">Revenue − purchase price</div></div>
        <div className="card-inner p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Active Customers</div><div className="mt-1 text-lg font-extrabold text-sky-400">{active.length}</div><div className="text-[10px] text-muted">of {rows.length} total</div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Left: purchase & verification */}
        <div className="space-y-4 lg:col-span-2">
          {/* Credentials */}
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300"><KeyRound className="h-4 w-4 text-brand" /> Credentials</h2>
            <label className="label">Login Email</label>
            <code className="mb-3 block truncate rounded-lg border border-line bg-panel2 px-3 py-2 font-mono text-xs text-zinc-100" title={a.login_email}>{a.login_email}</code>
            <label className="label">Password</label>
            <PasswordReveal accountId={a.id} accountCode={a.account_code} />
            <div className="my-4 border-t border-line" />
            <VerifyProfile accountId={a.id} currentProfile={a.psn_profile_name} isVerified={a.verification_status === "Verified"} />
          </div>

          {/* Purchase details */}
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300"><Gamepad2 className="h-4 w-4 text-brand" /> Purchase Details</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="label">Game ID</dt><dd className="font-mono text-xs">{a.game_code ?? "—"}</dd></div>
              <div><dt className="label">Console</dt><dd>{a.console ?? "—"} · {a.access_type}</dd></div>
              <div><dt className="label">Purchase Date</dt><dd>{fmtDate(a.purchase_date)}</dd></div>
              <div><dt className="label">Access Type</dt><dd>{a.access_type ?? "—"}</dd></div>
              <div className="col-span-2 border-t border-line pt-3">
                <dt className="label"><Truck className="mr-1 inline h-3 w-3" />Seller</dt>
                <dd className="text-sm">
                  {a.seller_id ? (
                    <Link href={`/sellers/${a.seller_id}`} className="font-semibold text-brand hover:underline">{a.seller_name}</Link>
                  ) : (a.seller_name ?? "—")}
                  {a.seller_contact && <span className="ml-2 text-xs text-muted">{a.seller_contact}</span>}
                </dd>
              </div>
              <div><dt className="label">Purchase Price</dt><dd>{inr(purchasePrice)}</dd></div>
              <div><dt className="label">Amount Paid</dt><dd className="text-green-400">{inr(amountPaid)}</dd></div>
            </dl>
            {a.notes && (
              <div className="mt-3 rounded-lg border border-line bg-panel2 p-3 text-xs text-zinc-300">
                <div className="label mb-1 flex items-center gap-1"><StickyNote className="h-3 w-3" />Notes</div>
                {a.notes}
              </div>
            )}
          </div>
        </div>

        {/* Right: customers */}
        <div className="space-y-4 lg:col-span-3">
          <div className="card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300"><Users className="h-4 w-4 text-brand" /> Assigned Customers ({rows.length})</h2>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">1 account → many customers</div>
            </div>
            <AssignmentForm accountId={a.id} accountCode={a.account_code} gameName={a.game_name} />

            <div className="mt-4 space-y-2">
              {rows.map((r) => (
                <div key={r.id} className="card-inner flex flex-wrap items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-zinc-100">{r.customer_name}</span>
                      <span className={badge(ASSIGNMENT_STATUS_STYLES, r.status)}>{r.status}</span>
                      {r.order_id && <span className="rounded bg-panel3 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">#{r.order_id}</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
                      {r.whatsapp && (
                        <a className="text-green-400 hover:underline" href={whatsappLink(r.whatsapp) ?? "#"} target="_blank" rel="noreferrer">{r.whatsapp}</a>
                      )}
                      <span>{fmtDate(r.assignment_date)}</span>
                      <span>{r.access_type}</span>
                      <span className="font-semibold text-zinc-300"><CircleDollarSign className="mr-0.5 inline h-3 w-3" />{inr(Number(r.amount_received))}</span>
                    </div>
                    {r.notes && <p className="mt-1 text-[10px] italic text-zinc-500">{r.notes}</p>}
                  </div>
                  <AssignmentActions assignmentId={r.id} accountId={a.id} status={r.status} />
                </div>
              ))}
              {rows.length === 0 && (
                <p className="py-6 text-center text-xs text-muted">No customers yet. This account can be assigned to multiple customers — use the button above.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
