import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, badge, ACCOUNT_STATUS_STYLES, VERIFICATION_STYLES, ASSIGNMENT_STATUS_STYLES } from "@/lib/format";
import { Search, Gamepad2, Truck, UserRound, ClipboardList, Gamepad } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const like = q ? `%${q.replace(/[%_]/g, "")}%` : null;

  const supabase = await createClient();

  const [accounts, sellers, customers, assignments, games] = like
    ? await Promise.all([
        supabase
          .from("accounts_safe")
          .select("id, account_code, game_name, game_code, login_email, psn_profile_name, seller_name, status, verification_status, purchase_price")
          .or(`account_code.ilike.${like},game_name.ilike.${like},game_code.ilike.${like},login_email.ilike.${like},psn_profile_name.ilike.${like},seller_name.ilike.${like}`)
          .limit(25),
        supabase.from("sellers").select("id, name, contact, email").or(`name.ilike.${like},contact.ilike.${like},email.ilike.${like}`).limit(15),
        supabase.from("customers").select("id, name, whatsapp, email").or(`name.ilike.${like},whatsapp.ilike.${like},email.ilike.${like}`).limit(15),
        supabase
          .from("assignments")
          .select("id, order_id, customer_name, whatsapp, amount_received, assignment_date, status, accounts(id, account_code, game_name)")
          .or(`order_id.ilike.${like},customer_name.ilike.${like},whatsapp.ilike.${like}`)
          .limit(25),
        supabase.from("games").select("id, name, game_id, console").or(`name.ilike.${like},game_id.ilike.${like}`).limit(10),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const aRows = accounts.data ?? [];
  const sRows = sellers.data ?? [];
  const cRows = customers.data ?? [];
  const asgRows = assignments.data ?? [];
  const gRows = games.data ?? [];
  const total = aRows.length + sRows.length + cRows.length + asgRows.length + gRows.length;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <form method="get" className="card flex items-center gap-2 p-3">
        <Search className="ml-2 h-5 w-5 shrink-0 text-brand" />
        <input
          name="q"
          defaultValue={q}
          autoFocus
          className="h-10 w-full bg-transparent text-base outline-none placeholder-zinc-600"
          placeholder="Universal search — game, account ID, PSN profile, email, seller, customer, order ID…"
        />
        <button type="submit" className="btn-primary shrink-0">Search</button>
      </form>

      {q && <p className="text-xs text-muted">{total} result{total === 1 ? "" : "s"} for “{q}”</p>}

      {aRows.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="flex items-center gap-2 border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300"><Gamepad2 className="h-4 w-4 text-brand" />Accounts ({aRows.length})</h2>
          <div className="divide-y divide-line">
            {aRows.map((a) => (
              <Link key={a.id} href={`/accounts/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 transition hover:bg-panel2">
                <span className="font-mono text-xs font-bold text-brand">{a.account_code}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{a.game_name}{a.game_code ? <span className="ml-2 font-mono text-[10px] font-normal text-zinc-500">{a.game_code}</span> : null}</span>
                <span className="truncate font-mono text-[11px] text-zinc-400">{a.login_email}</span>
                <span className="text-[11px] text-sky-300">{a.psn_profile_name ?? "profile not set"}</span>
                <span className="text-[10px] text-muted">{a.seller_name ?? ""}</span>
                <span className="font-mono text-[11px]">{inr(Number(a.purchase_price))}</span>
                <span className={badge(ACCOUNT_STATUS_STYLES, a.status)}>{a.status}</span>
                <span className={badge(VERIFICATION_STYLES, a.verification_status)}>{a.verification_status}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {gRows.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="flex items-center gap-2 border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300"><Gamepad className="h-4 w-4 text-brand" />Games ({gRows.length})</h2>
          <div className="divide-y divide-line">
            {gRows.map((g) => (
              <Link key={g.id} href={`/accounts?game=${encodeURIComponent(g.name)}`} className="flex items-center gap-3 p-3 hover:bg-panel2">
                <span className="text-sm font-semibold">{g.name}</span>
                {g.game_id && <span className="font-mono text-[10px] text-zinc-500">{g.game_id}</span>}
                <span className="text-[10px] text-muted">{g.console}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {asgRows.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="flex items-center gap-2 border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300"><ClipboardList className="h-4 w-4 text-brand" />Orders & Assignments ({asgRows.length})</h2>
          <div className="divide-y divide-line">
            {asgRows.map((a) => {
              const acct = (a as unknown as { accounts?: { id?: string; account_code?: string; game_name?: string } | null }).accounts;
              return (
                <div key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3">
                  <span className="font-mono text-[10px] text-sky-300">{a.order_id ? `#${a.order_id}` : "no order id"}</span>
                  <span className="text-sm font-semibold">{a.customer_name}</span>
                  <span className="text-[11px] text-green-400">{a.whatsapp ?? ""}</span>
                  {acct?.id && <Link href={`/accounts/${acct.id}`} className="font-mono text-xs font-bold text-brand hover:underline">{acct.account_code} · {acct.game_name}</Link>}
                  <span className="font-mono text-[11px]">{inr(Number(a.amount_received))}</span>
                  <span className="text-[10px] text-muted">{fmtDate(a.assignment_date)}</span>
                  <span className={badge(ASSIGNMENT_STATUS_STYLES, a.status)}>{a.status}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {cRows.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="flex items-center gap-2 border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300"><UserRound className="h-4 w-4 text-brand" />Customers ({cRows.length})</h2>
          <div className="divide-y divide-line">
            {cRows.map((c) => (
              <Link key={c.id} href={`/customers/${c.id}`} className="flex items-center gap-4 p-3 hover:bg-panel2">
                <span className="text-sm font-semibold">{c.name}</span>
                <span className="text-[11px] text-green-400">{c.whatsapp ?? ""}</span>
                <span className="truncate text-[11px] text-muted">{c.email ?? ""}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {sRows.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="flex items-center gap-2 border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300"><Truck className="h-4 w-4 text-brand" />Sellers ({sRows.length})</h2>
          <div className="divide-y divide-line">
            {sRows.map((s) => (
              <Link key={s.id} href={`/sellers/${s.id}`} className="flex items-center gap-4 p-3 hover:bg-panel2">
                <span className="text-sm font-semibold">{s.name}</span>
                <span className="text-[11px] text-green-400">{s.contact ?? ""}</span>
                <span className="truncate text-[11px] text-muted">{s.email ?? ""}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {q && total === 0 && (
        <p className="rounded-2xl border border-line bg-panel p-10 text-center text-sm text-muted">Nothing found for “{q}”. Try the game title, HD account code, PSN profile, email, seller, customer name/WhatsApp or order ID.</p>
      )}
      {!q && (
        <p className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">Type above — every field is searchable: game, account ID, PSN profile name, login email, seller, customer, WhatsApp, order ID, game ID.</p>
      )}
    </div>
  );
}
