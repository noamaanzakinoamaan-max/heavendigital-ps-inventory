import { NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";
import { detectMode, parseOrders, parsePurchases, type ImportMode } from "@/lib/parse";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { text?: string; mode?: ImportMode | "auto" };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const text = (body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "Paste some text first" }, { status: 400 });
  if (text.length > 50_000) return NextResponse.json({ error: "Text too large (max 50,000 chars)" }, { status: 400 });

  const supabase = await createClient();
  const { data: games } = await supabase.from("games").select("name").order("name");
  const knownGames = (games ?? []).map((g) => g.name as string);

  const mode: ImportMode = body.mode === "purchase" || body.mode === "order" ? body.mode : detectMode(text);
  const records = mode === "purchase" ? parsePurchases(text, knownGames) : parseOrders(text, knownGames);

  return NextResponse.json({ mode, records, source: "heuristic" });
}
