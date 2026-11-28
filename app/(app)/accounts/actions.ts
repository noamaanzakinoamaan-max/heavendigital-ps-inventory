"use server";

import { createClient, getUser } from "@/lib/supabase/server";
import { encryptSecret } from "@/lib/crypto";
import { revalidatePath } from "next/cache";

export interface AccountInput {
  gameName: string;
  gameId: string;
  console_: string;
  accessType: string;
  sellerName: string;
  sellerContact: string;
  sellerEmail: string;
  purchaseDate: string;
  purchasePrice: number;
  amountPaid: number;
  loginEmail: string;
  password: string;
  psnProfileName: string;
  verificationStatus: string;
  status: string;
  notes: string;
}

async function audit(action: string, entity: string, entityId: string | null, detail?: Record<string, unknown>) {
  try {
    const supabase = await createClient();
    const user = await getUser();
    await supabase.from("audit_log").insert({
      actor: user?.email ?? "unknown",
      action,
      entity,
      entity_id: entityId,
      detail: detail ?? null,
    });
  } catch {
    // Audit must never break the primary operation, but log to server console.
    console.warn("audit_log insert failed", action, entity, entityId);
  }
}

async function upsertGame(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: string,
  gameId: string,
  console_: string
) {
  const trimmed = name.trim();
  const { data: existing } = await supabase
    .from("games").select("id,name,game_id,console").ilike("name", trimmed).limit(1).maybeSingle();
  if (existing) {
    if ((gameId && existing.game_id !== gameId) || (console_ && existing.console !== console_)) {
      await supabase.from("games")
        .update({ game_id: gameId || existing.game_id, console: console_ || existing.console })
        .eq("id", existing.id);
    }
    return { id: existing.id as string, name: existing.name as string };
  }
  const { data, error } = await supabase
    .from("games")
    .insert({ name: trimmed, game_id: gameId || null, console: console_ || "PS5" })
    .select("id,name").single();
  if (error) throw new Error(`Failed to save game: ${error.message}`);
  return { id: data.id as string, name: data.name as string };
}

async function upsertSeller(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: string,
  contact: string,
  email: string
) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const { data: existing } = await supabase
    .from("sellers").select("id,name,contact,email").ilike("name", trimmed).limit(1).maybeSingle();
  if (existing) {
    const patch: Record<string, string> = {};
    if (contact && !existing.contact) patch.contact = contact;
    if (email && !existing.email) patch.email = email;
    if (Object.keys(patch).length) await supabase.from("sellers").update(patch).eq("id", existing.id);
    return { id: existing.id as string, name: existing.name as string, contact: existing.contact ?? contact };
  }
  const { data, error } = await supabase
    .from("sellers")
    .insert({ name: trimmed, contact: contact || null, email: email || null })
    .select("id,name,contact").single();
  if (error) throw new Error(`Failed to save seller: ${error.message}`);
  return { id: data.id as string, name: data.name as string, contact: data.contact };
}

export async function createAccount(input: AccountInput) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  if (!input.gameName?.trim()) throw new Error("Game name is required");
  if (!input.loginEmail?.trim()) throw new Error("Login email is required");
  if (!input.password) throw new Error("Password is required for a new account");

  const supabase = await createClient();
  const game = await upsertGame(supabase, input.gameName, input.gameId, input.console_);
  const seller = await upsertSeller(supabase, input.sellerName, input.sellerContact, input.sellerEmail);

  const row = {
    game_id: game.id,
    game_name: game.name,
    game_code: input.gameId?.trim() || null,
    console: input.console_ || "PS5",
    access_type: input.accessType || "Primary",
    seller_id: seller?.id ?? null,
    seller_name: seller?.name ?? (input.sellerName?.trim() || null),
    seller_contact: seller?.contact ?? (input.sellerContact?.trim() || null),
    purchase_date: input.purchaseDate || new Date().toISOString().slice(0, 10),
    purchase_price: Number(input.purchasePrice) || 0,
    amount_paid: Number(input.amountPaid) || 0,
    login_email: input.loginEmail.trim().toLowerCase(),
    password_enc: encryptSecret(input.password),
    psn_profile_name: input.psnProfileName?.trim() || null,
    verification_status: input.verificationStatus || "Unverified",
    status: input.status || "Available",
    notes: input.notes?.trim() || null,
  };

  const { data, error } = await supabase.from("accounts").insert(row).select("id,account_code").single();
  if (error) throw new Error(error.message);
  await audit("create_account", "accounts", data.account_code, { game: game.name, seller: seller?.name ?? null });
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { id: data.id as string, account_code: data.account_code as string };
}

export async function updateAccount(id: string, input: AccountInput) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  if (!input.gameName?.trim()) throw new Error("Game name is required");
  if (!input.loginEmail?.trim()) throw new Error("Login email is required");

  const supabase = await createClient();
  const game = await upsertGame(supabase, input.gameName, input.gameId, input.console_);
  const seller = await upsertSeller(supabase, input.sellerName, input.sellerContact, input.sellerEmail);

  const patch: Record<string, unknown> = {
    game_id: game.id,
    game_name: game.name,
    game_code: input.gameId?.trim() || null,
    console: input.console_ || "PS5",
    access_type: input.accessType || "Primary",
    seller_id: seller?.id ?? null,
    seller_name: seller?.name ?? (input.sellerName?.trim() || null),
    seller_contact: seller?.contact ?? (input.sellerContact?.trim() || null),
    purchase_date: input.purchaseDate || null,
    purchase_price: Number(input.purchasePrice) || 0,
    amount_paid: Number(input.amountPaid) || 0,
    login_email: input.loginEmail.trim().toLowerCase(),
    psn_profile_name: input.psnProfileName?.trim() || null,
    verification_status: input.verificationStatus || "Unverified",
    status: input.status || "Available",
    notes: input.notes?.trim() || null,
  };
  if (input.password) patch.password_enc = encryptSecret(input.password);

  const { data, error } = await supabase.from("accounts").update(patch).eq("id", id).select("account_code").single();
  if (error) throw new Error(error.message);
  await audit("update_account", "accounts", data.account_code, { password_changed: !!input.password });
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${id}`);
  revalidatePath("/dashboard");
  return { id };
}

export async function verifyProfile(accountId: string, profileName: string) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const name = profileName.trim();
  if (!name) throw new Error("PSN profile name is required to verify");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts")
    .update({ psn_profile_name: name, verification_status: "Verified" })
    .eq("id", accountId)
    .select("account_code")
    .single();
  if (error) throw new Error(error.message);
  await audit("verify_profile", "accounts", data.account_code, { profile_name: name });
  revalidatePath(`/accounts/${accountId}`);
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function updateProfileName(accountId: string, profileName: string) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const name = profileName.trim();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts")
    .update({ psn_profile_name: name || null })
    .eq("id", accountId)
    .select("account_code")
    .single();
  if (error) throw new Error(error.message);
  await audit("update_profile_name", "accounts", data.account_code, { profile_name: name });
  revalidatePath(`/accounts/${accountId}`);
  revalidatePath("/accounts");
  return { ok: true as const };
}

export async function setAccountStatus(accountId: string, status: string) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts").update({ status }).eq("id", accountId).select("account_code").single();
  if (error) throw new Error(error.message);
  await audit("set_status", "accounts", data.account_code, { status });
  revalidatePath(`/accounts/${accountId}`);
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export interface AssignmentInput {
  customerName: string;
  whatsapp: string;
  orderId: string;
  amountReceived: number;
  assignmentDate: string;
  accessType: string;
  status: string;
  notes: string;
}

export async function addAssignment(accountId: string, input: AssignmentInput) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const name = input.customerName.trim();
  if (!name) throw new Error("Customer name is required");

  const supabase = await createClient();

  // Find or create the customer (never duplicates: match by WhatsApp first, then exact name)
  let customerId: string | null = null;
  const wa = input.whatsapp.trim();
  if (wa) {
    const { data: byWa } = await supabase.from("customers").select("id").eq("whatsapp", wa).limit(1).maybeSingle();
    if (byWa) customerId = byWa.id;
  }
  if (!customerId) {
    const { data: byName } = await supabase.from("customers").select("id").ilike("name", name).limit(1).maybeSingle();
    if (byName && !wa) customerId = byName.id;
  }
  if (!customerId) {
    const { data: created, error: custErr } = await supabase
      .from("customers")
      .insert({ name, whatsapp: wa || null })
      .select("id").single();
    if (custErr) throw new Error(`Failed to save customer: ${custErr.message}`);
    customerId = created.id;
  }

  const { data: acct } = await supabase.from("accounts").select("account_code, status").eq("id", accountId).single();

  const { data, error } = await supabase
    .from("assignments")
    .insert({
      account_id: accountId,
      customer_id: customerId,
      customer_name: name,
      whatsapp: wa || null,
      order_id: input.orderId.trim() || null,
      amount_received: Number(input.amountReceived) || 0,
      assignment_date: input.assignmentDate || new Date().toISOString().slice(0, 10),
      access_type: input.accessType || "Primary",
      status: input.status || "Active",
      notes: input.notes?.trim() || null,
    })
    .select("id").single();
  if (error) throw new Error(error.message);

  // Auto-advance account status from Available -> Partial when first active assignment lands
  if (acct?.status === "Available") {
    const { count } = await supabase
      .from("assignments").select("id", { count: "exact", head: true })
      .eq("account_id", accountId).eq("status", "Active");
    if ((count ?? 0) > 0) {
      await supabase.from("accounts").update({ status: "Partial" }).eq("id", accountId);
    }
  }

  await audit("add_assignment", "assignments", data.id, { account: acct?.account_code, customer: name, order: input.orderId || null });
  revalidatePath(`/accounts/${accountId}`);
  revalidatePath("/assignments");
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { id: data.id as string };
}

export async function setAssignmentStatus(assignmentId: string, accountId: string, status: string) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const supabase = await createClient();
  const { error } = await supabase.from("assignments").update({ status }).eq("id", assignmentId);
  if (error) throw new Error(error.message);
  await audit("set_assignment_status", "assignments", assignmentId, { status });
  revalidatePath(`/accounts/${accountId}`);
  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  return { ok: true as const };
}
