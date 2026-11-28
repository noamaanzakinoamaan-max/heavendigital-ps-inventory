import { createClient } from "@/lib/supabase/server";
import AccountForm from "@/components/AccountForm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: account }, { data: games }, { data: sellers }] = await Promise.all([
    supabase.from("accounts_safe").select("*").eq("id", id).single(),
    supabase.from("games").select("name, game_id").order("name"),
    supabase.from("sellers").select("name, contact").order("name"),
  ]);
  if (!account) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href={`/accounts/${id}`} className="rounded-lg border border-line p-2 text-zinc-400 hover:text-white"><ChevronLeft className="h-4 w-4" /></Link>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Edit <span className="text-brand">{account.account_code}</span></h1>
          <p className="text-xs text-muted">Updating the PSN profile name never creates a duplicate account.</p>
        </div>
      </div>
      <AccountForm
        initial={{
          id: account.id,
          gameName: account.game_name,
          gameId: account.game_code ?? "",
          console_: account.console ?? "PS5",
          accessType: account.access_type ?? "Primary",
          sellerName: account.seller_name ?? "",
          sellerContact: account.seller_contact ?? "",
          sellerEmail: "",
          purchaseDate: account.purchase_date ?? "",
          purchasePrice: Number(account.purchase_price),
          amountPaid: Number(account.amount_paid),
          loginEmail: account.login_email,
          psnProfileName: account.psn_profile_name ?? "",
          verificationStatus: account.verification_status,
          status: account.status,
          notes: account.notes ?? "",
        }}
        games={games ?? []}
        sellers={sellers ?? []}
      />
    </div>
  );
}
