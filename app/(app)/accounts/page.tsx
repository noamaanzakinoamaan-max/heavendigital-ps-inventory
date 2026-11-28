import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { inr, fmtDate, badge, ACCOUNT_STATUS_STYLES, VERIFICATION_STYLES } from "@/lib/format";
import { Gamepad2, Plus, Filter, X } from "lucide-react";
import type { AccountSafeRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const game = typeof sp.game === "string" ? sp.game : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const verification = typeof sp.verification === "string" ? sp.verification : "";
  const access = typeof sp.access === "string" ? sp.access : "";

  const supabase = await createClient();

  let query = supabase
    .from("accounts_safe")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);

  if (q) {
    const like = `%${q.replace(/[%_]/g, "")}%`;
    query = query.or(
      [
        `account_code.ilike.${like}`,
        `game_name.ilike.${like}`,
        `psn_profile_name.ilike.${like}`,
        `login_email.ilike.${like}`,
        `seller_name.ilike.${like}`,
        `game_code.ilike.${like}`,
      ].join(",")
    );
  }
  if (game) query = query.ilike("game_name", game);
  if (status) query = query.eq("status", status);
  if (verification) query = query.eq("verification_status", verification);
  if (access) query = query.eq("access_type", access);

  const { data, error } = await query;
  const accounts = (data ?? []) as AccountSafeRow[];

  // distinct game names for the filter dropdown
  const { data: gameRows } = await supabase.from("games").select("name").order("name");
  const gameNames = (gameRows ?? []).map((g) => g.name);

  const hasFilter = !!(q || game || status || verification || access);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Account <span className="text-brand">Inventory</span></h1>
          <p className="text-xs text-muted">{accounts.length} record{accounts.length === 1 ? "" : "s"}{hasFilter ? " matching filters" : ""}</p>
        </div>
        <Link href="/accounts/new" className="btn-primary"><Plus className="h-4 w-4" /> New Purchase</Link>
      </div>

      {/* Filters */}
      <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
        <div className="min-w-[200px] flex-1">
          <label className="label" htmlFor="q"><Filter className="mr-1 inline h-3 w-3" />Search</label>
          <input id="q" name="q" defaultValue={q} className="input" placeholder="HD-00001, GTA V, profile, email, seller…" />
        </div>
        <div>
          <label className="label" htmlFor="game">Game</label>
          <select id="game" name="game" defaultValue={game} className="input w-44">
            <option value="">All games</option>
            {gameNames.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status} className="input w-36">
            <option value="">All</option>
            {["Available","Partial","Sold Out","Locked","Banned","Refunded"].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="verification">Verification</label>
          <select id="verification" name="verification" defaultValue={verification} className="input w-36">
            <option value="">All</option>
            {["Verified","Unverified","Failed"].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="access">Access</label>
          <select id="access" name="access" defaultValue={access} className="input w-32">
            <option value="">All</option>
            {["Primary","Secondary","Full"].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-ghost">Apply</button>
        {hasFilter && <Link href="/accounts" className="btn-ghost text-muted"><X className="h-4 w-4" />Clear</Link>}
      </form>

      {error && <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-400">{error.message}</p>}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead className="bg-panel2">
              <tr>
                <th className="th">Account</th>
                <th className="th">Game</th>
                <th className="th">Console</th>
                <th className="th">Seller</th>
                <th className="th">Bought</th>
                <th className="th text-right">Price</th>
                <th className="th">Profile</th>
                <th className="th">Status</th>
                <th className="th">Verify</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="row">
                  <td className="td">
                    <Link href={`/accounts/${a.id}`} className="font-mono text-xs font-bold text-brand hover:underline">{a.account_code}</Link>
                    <div className="max-w-[160px] truncate font-mono text-[10px] text-zinc-500" title={a.login_email}>{a.login_email}</div>
                  </td>
                  <td className="td max-w-[200px]">
                    <div className="truncate font-semibold" title={a.game_name}>{a.game_name}</div>
                    {a.game_code && <div className="font-mono text-[10px] text-zinc-500">{a.game_code}</div>}
                  </td>
                  <td className="td text-xs text-muted">{a.console}<div className="text-[10px]">{a.access_type}</div></td>
                  <td className="td max-w-[140px] truncate text-xs">{a.seller_name ?? "—"}</td>
                  <td className="td text-xs text-muted">{fmtDate(a.purchase_date)}</td>
                  <td className="td text-right font-mono text-xs">{inr(Number(a.purchase_price))}</td>
                  <td className="td max-w-[150px] truncate text-xs" title={a.psn_profile_name ?? ""}>{a.psn_profile_name ?? <span className="text-zinc-600">not set</span>}</td>
                  <td className="td"><span className={badge(ACCOUNT_STATUS_STYLES, a.status)}>{a.status}</span></td>
                  <td className="td"><span className={badge(VERIFICATION_STYLES, a.verification_status)}>{a.verification_status}</span></td>
                </tr>
              ))}
              {accounts.length === 0 && (
                <tr><td colSpan={9} className="td py-12 text-center">
                  <Gamepad2 className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
                  <p className="text-sm text-muted">{hasFilter ? "Nothing matches these filters." : "No accounts yet — add your first purchase."}</p>
                  {!hasFilter && <Link href="/accounts/new" className="btn-primary mt-4"><Plus className="h-4 w-4" />Add first account</Link>}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
