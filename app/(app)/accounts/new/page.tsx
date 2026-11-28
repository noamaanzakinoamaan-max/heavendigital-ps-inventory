import { createClient } from "@/lib/supabase/server";
import AccountForm from "@/components/AccountForm";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewAccountPage() {
  const supabase = await createClient();
  const [{ data: games }, { data: sellers }] = await Promise.all([
    supabase.from("games").select("name, game_id").order("name"),
    supabase.from("sellers").select("name, contact").order("name"),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/accounts" className="rounded-lg border border-line p-2 text-zinc-400 hover:text-white"><ChevronLeft className="h-4 w-4" /></Link>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Add <span className="text-brand">Account Purchase</span></h1>
          <p className="text-xs text-muted">Each purchased account gets its own unique HD-00000 Account ID.</p>
        </div>
      </div>
      <AccountForm games={games ?? []} sellers={sellers ?? []} />
    </div>
  );
}
