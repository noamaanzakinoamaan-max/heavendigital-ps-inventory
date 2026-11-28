import { createClient } from "@/lib/supabase/server";
import ImportClient from "@/components/ImportClient";
import { Wand2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const supabase = await createClient();
  const [{ data: games }, { data: accounts }, { data: orders }] = await Promise.all([
    supabase.from("games").select("name, game_id").order("name"),
    supabase
      .from("accounts_safe")
      .select("id, account_code, login_email, game_name, psn_profile_name")
      .order("account_code")
      .limit(5000),
    supabase.from("assignments").select("order_id").not("order_id", "is", null).limit(5000),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-white"><Wand2 className="h-6 w-6 text-brand" />Smart <span className="text-brand">Paste-to-Entry</span></h1>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Paste any seller message, purchase note or customer order below. The built-in parser extracts games, emails, passwords, PSN profiles, prices, dates, WhatsApp numbers and order IDs — entirely on this server, so credentials are never sent to third-party AI.
          Review the preview, fix anything, then import. Duplicates are detected and <span className="font-semibold text-zinc-300">existing records are never overwritten without your explicit choice</span>.
        </p>
      </div>
      <ImportClient
        games={(games ?? []).map((g) => ({ name: g.name as string, game_id: g.game_id as string | null }))}
        existingAccounts={(accounts ?? []).map((a) => ({ id: a.id as string, code: a.account_code as string, email: (a.login_email ?? "") as string, game: (a.game_name ?? "") as string, profile: (a.psn_profile_name ?? null) as string | null }))}
        existingOrderIds={(orders ?? []).map((o) => o.order_id as string)}
      />
    </div>
  );
}
