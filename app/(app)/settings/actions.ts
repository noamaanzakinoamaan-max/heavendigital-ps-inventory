"use server";

import { createClient, getUser } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createGame(input: { name: string; gameId: string; console_: string; region: string }) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const name = input.name.trim();
  if (!name) throw new Error("Game name is required");
  const supabase = await createClient();
  const { data: existing } = await supabase.from("games").select("id").ilike("name", name).limit(1).maybeSingle();
  if (existing) throw new Error(`Game "${name}" already exists`);
  const { error } = await supabase.from("games")
    .insert({ name, game_id: input.gameId.trim() || null, console: input.console_ || "PS5", region: input.region.trim() || "India" });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  return { ok: true as const };
}

export async function updateCustomer(id: string, input: { name: string; whatsapp: string; email: string; notes: string }) {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");
  const supabase = await createClient();
  const { error } = await supabase.from("customers")
    .update({ name: input.name.trim(), whatsapp: input.whatsapp.trim() || null, email: input.email.trim() || null, notes: input.notes.trim() || null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/customers/${id}`);
  revalidatePath("/customers");
  return { ok: true as const };
}
