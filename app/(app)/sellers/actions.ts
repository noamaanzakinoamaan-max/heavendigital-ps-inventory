"use server";

import { createClient, getUser } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function audit(action: string, entity: string, entityId: string | null, detail?: Record<string, unknown>) {
  const supabase = await createClient();
  const user = await getUser();
  await supabase.from("audit_log").insert({
    actor: user?.email ?? "unknown", action, entity, entity_id: entityId, detail: detail ?? null,
  });
}

export async function createSeller(input: { name: string; contact: string; email: string; notes: string }) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const name = input.name.trim();
  if (!name) throw new Error("Seller name is required");
  const supabase = await createClient();
  const { data: existing } = await supabase.from("sellers").select("id").ilike("name", name).limit(1).maybeSingle();
  if (existing) throw new Error(`Seller "${name}" already exists`);
  const { data, error } = await supabase.from("sellers")
    .insert({ name, contact: input.contact.trim() || null, email: input.email.trim() || null, notes: input.notes.trim() || null })
    .select("id").single();
  if (error) throw new Error(error.message);
  await audit("create_seller", "sellers", name, {});
  revalidatePath("/sellers");
  return { id: data.id as string };
}

export async function updateSeller(id: string, input: { name: string; contact: string; email: string; notes: string }) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const supabase = await createClient();
  const { error } = await supabase.from("sellers")
    .update({ name: input.name.trim(), contact: input.contact.trim() || null, email: input.email.trim() || null, notes: input.notes.trim() || null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  await audit("update_seller", "sellers", id, {});
  revalidatePath("/sellers");
  revalidatePath(`/sellers/${id}`);
  return { ok: true as const };
}

/** Record a payment to a seller against a specific account (or in general). */
export async function recordSellerPayment(input: {
  sellerId: string;
  accountId: string | null;
  amount: number;
  paid: number;
  status: string;
  paidAt: string | null;
}) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const supabase = await createClient();

  const { error } = await supabase.from("payments").insert({
    seller_id: input.sellerId,
    account_id: input.accountId || null,
    amount: Number(input.amount) || 0,
    paid: Number(input.paid) || 0,
    status: input.status || "Pending",
    paid_at: input.paidAt || null,
  });
  if (error) throw new Error(error.message);

  // Keep accounts.amount_paid in sync for per-account pending calculations
  if (input.accountId && Number(input.paid) > 0) {
    const { data: acct } = await supabase.from("accounts").select("amount_paid, purchase_price").eq("id", input.accountId).single();
    if (acct) {
      const newPaid = Math.min(Number(acct.amount_paid) + Number(input.paid), Number(acct.purchase_price));
      await supabase.from("accounts").update({ amount_paid: newPaid }).eq("id", input.accountId);
    }
  }

  await audit("record_seller_payment", "payments", input.sellerId, { amount: input.amount, paid: input.paid, account_id: input.accountId });
  revalidatePath(`/sellers/${input.sellerId}`);
  revalidatePath("/sellers");
  revalidatePath("/dashboard");
  return { ok: true as const };
}
