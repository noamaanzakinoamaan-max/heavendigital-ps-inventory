import { createClient } from "@/lib/supabase/server";
import AddGameForm from "@/components/AddGameForm";
import { fmtDateTime } from "@/lib/format";
import { Gamepad, ScrollText, ShieldCheck, Server } from "lucide-react";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  create_account: "Created account",
  update_account: "Updated account",
  verify_profile: "Verified PSN profile",
  update_profile_name: "Updated PSN profile",
  set_status: "Changed account status",
  add_assignment: "Assigned customer",
  set_assignment_status: "Assignment status changed",
  create_seller: "Created seller",
  update_seller: "Updated seller",
  record_seller_payment: "Recorded seller payment",
  reveal_password: "Revealed password",
  export: "Exported data",
  backup: "Downloaded backup",
  import_create_account: "Smart Import: created account",
  import_update_account: "Smart Import: updated account",
  import_create_assignment: "Smart Import: created assignment",
};

export default async function SettingsPage() {
  const supabase = await createClient();

  const [{ data: games }, { data: audit }] = await Promise.all([
    supabase.from("games").select("*").order("name"),
    supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(40),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Settings & <span className="text-brand">Audit</span></h1>
        <p className="text-xs text-muted">Game catalog, security posture and a full audit trail of sensitive actions.</p>
      </div>

      {/* Games */}
      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300"><Gamepad className="h-4 w-4 text-brand" />Game Catalog ({(games ?? []).length})</h2>
        <AddGameForm />
        <div className="mt-4 flex flex-wrap gap-2">
          {(games ?? []).map((g) => (
            <span key={g.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-panel2 px-3 py-1 text-xs text-zinc-300">
              <span className="font-semibold">{g.name}</span>
              {g.game_id && <code className="font-mono text-[10px] text-zinc-500">{g.game_id}</code>}
              <span className="text-[10px] text-zinc-600">{g.console}</span>
            </span>
          ))}
          {(games ?? []).length === 0 && <p className="text-xs text-muted">No games yet — they are created automatically when you add account purchases.</p>}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Audit log */}
        <section className="card overflow-hidden lg:col-span-3">
          <h2 className="flex items-center gap-2 border-b border-line p-4 text-xs font-bold uppercase tracking-wider text-zinc-300"><ScrollText className="h-4 w-4 text-brand" />Audit Log (latest 40)</h2>
          <div className="max-h-[480px] divide-y divide-line overflow-y-auto">
            {(audit ?? []).map((row) => (
              <div key={row.id} className="flex items-start justify-between gap-3 p-3 text-xs">
                <div className="min-w-0">
                  <span className={row.action === "reveal_password" ? "font-bold text-red-400" : row.action.startsWith("export") || row.action === "backup" ? "font-bold text-sky-400" : "font-semibold text-zinc-200"}>
                    {ACTION_LABELS[row.action] ?? row.action}
                  </span>
                  <span className="ml-2 font-mono text-[10px] text-zinc-500">{row.entity_id ?? ""}</span>
                  <div className="text-[10px] text-muted">{row.actor}</div>
                </div>
                <time className="whitespace-nowrap text-[10px] text-zinc-500">{fmtDateTime(row.created_at)}</time>
              </div>
            ))}
            {(audit ?? []).length === 0 && <p className="p-6 text-center text-xs text-muted">No audit entries yet.</p>}
          </div>
        </section>

        {/* Security posture */}
        <section className="card p-5 lg:col-span-2">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300"><ShieldCheck className="h-4 w-4 text-green-400" />Security Posture</h2>
          <ul className="space-y-2 text-[11px] leading-relaxed text-zinc-300">
            {[
              "Supabase Auth email sign-in required for every page and API route",
              "Row Level Security enabled on all tables — authenticated role only, no anon access",
              "Account passwords stored as AES-256-GCM ciphertext (CREDENTIALS_KEY env var)",
              "Password reveals and every export/backup are written to the audit log",
              "Exports read from the accounts_safe view — the password column never leaves the database",
              "AI extraction runs locally; pasted credentials are never sent to third parties",
            ].map((t, i) => (
              <li key={i} className="flex items-start gap-2"><span className="mt-0.5 text-green-500">✓</span>{t}</li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl border border-line bg-panel2 p-3 text-[10px] leading-relaxed text-zinc-500">
            <div className="mb-1 flex items-center gap-1 font-bold text-zinc-400"><Server className="h-3.5 w-3.5" />Infrastructure</div>
            Supabase project <code className="rounded bg-panel3 px-1 font-mono">pygwygwztztthsukalgp</code> (ap-south-1) · Hosted on Vercel · Repo: noamaanzakinoamaan-max/heavendigital-ps-inventory
          </div>
        </section>
      </div>
    </div>
  );
}
