import { NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";
import { decryptSecret } from "@/lib/crypto";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let accountId: string | undefined;
  try {
    ({ accountId } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!accountId) return NextResponse.json({ error: "accountId is required" }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts")
    .select("id, account_code, password_enc")
    .eq("id", accountId)
    .single();
  if (error || !data) return NextResponse.json({ error: "Account not found" }, { status: 404 });
  if (!data.password_enc) return NextResponse.json({ error: "No password stored for this account" }, { status: 404 });

  let password: string;
  try {
    password = decryptSecret(data.password_enc);
  } catch {
    return NextResponse.json({ error: "Stored credential could not be decrypted" }, { status: 500 });
  }

  // Audit every reveal — passwords must never be copied into logs.
  await supabase.from("audit_log").insert({
    actor: user.email ?? "unknown",
    action: "reveal_password",
    entity: "accounts",
    entity_id: data.account_code,
    detail: { reason: "manual reveal via UI" },
  });

  return NextResponse.json({ password });
}
