import { NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Full logical backup as JSON. password_enc is DELIBERATELY EXCLUDED —
// credential material is never present in any backup produced by this app.
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const [games, sellers, customers, accounts, assignments, payments, settings] = await Promise.all([
    supabase.from("games").select("*"),
    supabase.from("sellers").select("*"),
    supabase.from("customers").select("*"),
    // accounts_safe excludes password_enc by construction.
    supabase.from("accounts_safe").select("*"),
    supabase.from("assignments").select("*"),
    supabase.from("payments").select("*"),
    supabase.from("app_settings").select("key, value, updated_at"),
  ]);

  const payload = {
    app: "heavendigital-ps-inventory",
    exported_at: new Date().toISOString(),
    exported_by: user.email ?? null,
    schema_version: 1,
    note: "Passwords are excluded from this backup by design. A full database dump (including encrypted credentials) must be taken from Supabase directly: supabase db dump, or the Supabase dashboard backups panel.",
    tables: {
      games: games.data ?? [],
      sellers: sellers.data ?? [],
      customers: customers.data ?? [],
      accounts: accounts.data ?? [],
      assignments: assignments.data ?? [],
      payments: payments.data ?? [],
      app_settings: settings.data ?? [],
    },
  };

  await supabase.from("audit_log").insert({
    actor: user.email ?? "unknown",
    action: "backup",
    entity: "database",
    entity_id: null,
    detail: {
      games: payload.tables.games.length,
      sellers: payload.tables.sellers.length,
      customers: payload.tables.customers.length,
      accounts: payload.tables.accounts.length,
      assignments: payload.tables.assignments.length,
    },
  });

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="heavendigital-backup-${stamp}.json"`,
    },
  });
}
