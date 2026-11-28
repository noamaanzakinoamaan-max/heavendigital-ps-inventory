import { NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";
import { encryptSecret } from "@/lib/crypto";

export const runtime = "nodejs";

type Row = Record<string, unknown>;
interface ImportBody {
  mode: "purchase" | "order";
  rows: Row[];
}

async function audit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  actor: string,
  action: string,
  entityId: string | null,
  detail: Record<string, unknown>
) {
  await supabase.from("audit_log").insert({ actor, action, entity: "smart_import", entity_id: entityId, detail });
}

async function upsertGame(supabase: Awaited<ReturnType<typeof createClient>>, name: string, gameId: string | null, console_: string | null) {
  const { data: existing } = await supabase.from("games").select("id,name").ilike("name", name).limit(1).maybeSingle();
  if (existing) return { id: existing.id as string, name: existing.name as string };
  const { data, error } = await supabase
    .from("games")
    .insert({ name, game_id: gameId, console: console_ ?? "PS5" })
    .select("id,name").single();
  if (error) throw new Error(`Game "${name}": ${error.message}`);
  return { id: data.id as string, name: data.name as string };
}

async function upsertSeller(supabase: Awaited<ReturnType<typeof createClient>>, name: string, contact: string | null) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const { data: existing } = await supabase.from("sellers").select("id,name,contact").ilike("name", trimmed).limit(1).maybeSingle();
  if (existing) {
    if (contact && !existing.contact) await supabase.from("sellers").update({ contact }).eq("id", existing.id);
    return { id: existing.id as string, name: existing.name as string };
  }
  const { data, error } = await supabase.from("sellers").insert({ name: trimmed, contact: contact || null }).select("id,name").single();
  if (error) throw new Error(`Seller "${trimmed}": ${error.message}`);
  return { id: data.id as string, name: data.name as string };
}

async function findCustomer(supabase: Awaited<ReturnType<typeof createClient>>, name: string | null, whatsapp: string | null) {
  if (whatsapp) {
    const { data } = await supabase.from("customers").select("id").eq("whatsapp", whatsapp).limit(1).maybeSingle();
    if (data) return data.id as string;
  }
  if (name) {
    const { data } = await supabase.from("customers").select("id").ilike("name", name).limit(1).maybeSingle();
    if (data) return data.id as string;
  }
  const { data, error } = await supabase
    .from("customers")
    .insert({ name: name || "Unknown Customer", whatsapp: whatsapp || null })
    .select("id").single();
  if (error) throw new Error(`Customer "${name}": ${error.message}`);
  return data.id as string;
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: ImportBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { mode, rows } = body;
  if (!Array.isArray(rows) || rows.length === 0) return NextResponse.json({ error: "No rows to import" }, { status: 400 });
  if (rows.length > 500) return NextResponse.json({ error: "Max 500 rows per import" }, { status: 400 });

  const supabase = await createClient();
  const actor = user.email ?? "unknown";
  const created: number[] = [];
  const updated: number[] = [];
  const skipped: { index: number; reason: string }[] = [];
  const seenKeys = new Set<string>();

  if (mode === "purchase") {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const action = (r.action as string) || "create";
      if (action === "skip") { skipped.push({ index: i, reason: "skipped by user" }); continue; }

      const email = String(r.loginEmail ?? "").trim().toLowerCase();
      const gameName = String(r.gameName ?? "").trim();
      if (!email) { skipped.push({ index: i, reason: "missing login email" }); continue; }
      if (!gameName) { skipped.push({ index: i, reason: "missing game name (pick one in the preview)" }); continue; }

      const dupKey = `${email}|${gameName.toLowerCase()}`;
      if (seenKeys.has(dupKey)) { skipped.push({ index: i, reason: "duplicate inside pasted text" }); continue; }
      seenKeys.add(dupKey);

      try {
        const game = await upsertGame(supabase, gameName, (r.gameId as string) || null, (r.console as string) || null);
        const seller = r.sellerName ? await upsertSeller(supabase, String(r.sellerName), (r.sellerContact as string) || null) : null;

        if (action === "update" && r.existingId) {
          const patch: Record<string, unknown> = {
            game_id: game.id,
            game_name: game.name,
            game_code: (r.gameId as string) || null,
            console: (r.console as string) || "PS5",
            access_type: (r.accessType as string) || "Primary",
            seller_id: seller?.id ?? null,
            seller_name: seller?.name ?? ((r.sellerName as string) || null),
            seller_contact: (r.sellerContact as string) || null,
            purchase_date: (r.purchaseDate as string) || null,
            purchase_price: Number(r.purchasePrice) || 0,
            ...(r.psnProfileName ? { psn_profile_name: String(r.psnProfileName).trim() } : {}),
            notes: (r.notes as string) || null,
          };
          // Only touch credentials when the seller message actually includes one — user confirmed the overwrite in preview.
          if (r.password) patch.password_enc = encryptSecret(String(r.password));
          const { error } = await supabase.from("accounts").update(patch).eq("id", r.existingId as string);
          if (error) throw new Error(error.message);
          updated.push(i);
          await audit(supabase, actor, "import_update_account", String(r.existingId), { email, game: gameName });
          continue;
        }

        if (!r.password) { skipped.push({ index: i, reason: "missing password" }); continue; }

        // Final server-side duplicate check (email + game) unless user explicitly chose create-anyway.
        if (action !== "create_anyway") {
          const { data: dup } = await supabase
            .from("accounts").select("account_code").ilike("login_email", email).ilike("game_name", gameName).limit(1).maybeSingle();
          if (dup) { skipped.push({ index: i, reason: `duplicate of ${dup.account_code} (same email + game)` }); continue; }
        }

        const { data, error } = await supabase.from("accounts").insert({
          game_id: game.id,
          game_name: game.name,
          game_code: (r.gameId as string) || null,
          console: (r.console as string) || "PS5",
          access_type: (r.accessType as string) || "Primary",
          seller_id: seller?.id ?? null,
          seller_name: seller?.name ?? ((r.sellerName as string) || null),
          seller_contact: (r.sellerContact as string) || null,
          purchase_date: (r.purchaseDate as string) || new Date().toISOString().slice(0, 10),
          purchase_price: Number(r.purchasePrice) || 0,
          amount_paid: Number(r.amountPaid ?? r.purchasePrice) || 0,
          login_email: email,
          password_enc: encryptSecret(String(r.password)),
          psn_profile_name: (r.psnProfileName as string)?.trim() || null,
          verification_status: r.psnProfileName ? "Verified" : "Unverified",
          status: "Available",
          notes: (r.notes as string) || null,
        }).select("id, account_code").single();
        if (error) throw new Error(error.message);
        created.push(i);
        await audit(supabase, actor, "import_create_account", data.account_code, { email, game: gameName });
      } catch (e) {
        skipped.push({ index: i, reason: e instanceof Error ? e.message : "failed" });
      }
    }
  } else {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const action = (r.action as string) || "create";
      if (action === "skip") { skipped.push({ index: i, reason: "skipped by user" }); continue; }

      const orderId = String(r.orderId ?? "").trim();
      try {
        // Resolve the account this order belongs to: by explicit id, account code, login email, or PSN profile.
        let accountId: string | null = (r.accountId as string) || null;
        if (!accountId && r.matchCode) {
          const { data } = await supabase.from("accounts").select("id").ilike("account_code", String(r.matchCode)).limit(1).maybeSingle();
          accountId = data?.id ?? null;
        }
        if (!accountId && r.matchEmail) {
          const { data } = await supabase.from("accounts").select("id").ilike("login_email", String(r.matchEmail)).limit(1).maybeSingle();
          accountId = data?.id ?? null;
        }
        if (!accountId && r.matchProfile) {
          const { data } = await supabase.from("accounts").select("id").ilike("psn_profile_name", String(r.matchProfile)).limit(1).maybeSingle();
          accountId = data?.id ?? null;
        }
        if (!accountId) { skipped.push({ index: i, reason: "no matching account (use HD code, login email or PSN profile in the message)" }); continue; }

        if (orderId) {
          const { data: dup } = await supabase.from("assignments").select("id").eq("order_id", orderId).limit(1).maybeSingle();
          if (dup) { skipped.push({ index: i, reason: `duplicate order ${orderId}` }); continue; }
        }

        const customerId = await findCustomer(supabase, (r.customerName as string) || null, (r.whatsapp as string) || null);
        const { data: acct } = await supabase.from("accounts").select("account_code, status").eq("id", accountId).single();

        const { error } = await supabase.from("assignments").insert({
          account_id: accountId,
          customer_id: customerId,
          customer_name: (r.customerName as string) || "Unknown Customer",
          whatsapp: (r.whatsapp as string) || null,
          order_id: orderId || null,
          amount_received: Number(r.amountReceived) || 0,
          assignment_date: (r.assignmentDate as string) || new Date().toISOString().slice(0, 10),
          access_type: (r.accessType as string) || "Primary",
          status: "Active",
          notes: (r.notes as string) || null,
        });
        if (error) throw new Error(error.message);

        if (acct?.status === "Available") {
          await supabase.from("accounts").update({ status: "Partial" }).eq("id", accountId);
        }
        created.push(i);
        await audit(supabase, actor, "import_create_assignment", acct?.account_code ?? accountId, { order: orderId || null });
      } catch (e) {
        skipped.push({ index: i, reason: e instanceof Error ? e.message : "failed" });
      }
    }
  }

  return NextResponse.json({ created: created.length, updated: updated.length, skipped });
}
