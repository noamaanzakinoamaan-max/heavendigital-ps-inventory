// Smart Paste extraction engine.
// Runs 100% locally (no external API calls) so pasted credentials never leave the server.
// If OPENAI_API_KEY is configured, /api/parse may additionally use it — disabled by default.

export type ImportMode = "purchase" | "order";

export interface PurchaseRecord {
  id: string;
  gameName: string | null;
  gameId: string | null;
  console: string | null;
  accessType: string | null;
  sellerName: string | null;
  sellerContact: string | null;
  purchaseDate: string | null; // ISO yyyy-mm-dd
  purchasePrice: number | null;
  amountPaid: number | null;
  loginEmail: string | null;
  password: string | null;
  psnProfileName: string | null;
  notes: string | null;
  raw: string;
}

export interface OrderRecord {
  id: string;
  matchEmail: string | null;
  matchProfile: string | null;
  matchCode: string | null;
  gameName: string | null;
  customerName: string | null;
  whatsapp: string | null;
  orderId: string | null;
  amountReceived: number | null;
  assignmentDate: string | null;
  accessType: string | null;
  notes: string | null;
  raw: string;
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const GLOBAL_EMAIL_RE = new RegExp(EMAIL_RE, "g");
const PHONE_RE = /(\+?91[\s\-]?)?[6-9](?:[\s\-]?\d){9}/;

function normPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
  if (digits.length === 10) return "+91" + digits;
  return (digits.length && raw.trim().startsWith("+") ? "+" : "") + digits;
}

function firstMatch(block: string, re: RegExp): string | null {
  const m = block.match(re);
  return m ? m[1].trim() : null;
}

function toNumber(s: string | null | undefined): number | null {
  if (!s) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function toIsoDate(block: string): string | null {
  const iso = block.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const m = block.match(/\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})\b/);
  if (!m) return null;
  let d = Number(m[1]);
  let mo = Number(m[2]);
  let y = Number(m[3]);
  if (d <= 12 && mo > 12) [d, mo] = [mo, d];
  if (y < 100) y += 2000;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function splitBlocks(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  // Split on blank lines or record-starting bullets/numbers, keep delimiters out.
  const rough = normalized.split(/\n\s*\n+/);
  const blocks: string[] = [];
  for (const chunk of rough) {
    const parts = chunk.split(/\n(?=\s*(?:\d{1,2}[\)\.:-]|[-*•])\s+)/);
    for (const p of parts) {
      const trimmed = p.trim();
      if (trimmed) blocks.push(trimmed);
    }
  }
  return blocks;
}

export function detectMode(text: string): ImportMode {
  const t = text.toLowerCase();
  const orderHints = (t.match(/order|customer|buyer|delivery|received/g) ?? []).length;
  const purchaseHints = (t.match(/seller|purchase|bought|password|pass|cost|price/g) ?? []).length;
  return orderHints > purchaseHints ? "order" : "purchase";
}

export function parsePurchases(text: string, knownGames: string[]): PurchaseRecord[] {
  return splitBlocks(text).map((block, i) => {
    const emails = block.match(GLOBAL_EMAIL_RE) ?? [];
    const loginEmail = emails[0] ?? null;

    const password = firstMatch(block, /(?:password|pass|pwd|psw|mpin)\s*(?:is|:|=|-)?\s*["'`]?([^\s"'`,;|]{4,})/i);
    const psnProfileName = firstMatch(
      block,
      /(?:psn(?:\s*(?:profile|id|name))?|profile|gamer\s*tag|online\s*id|psuid)\s*(?:name)?\s*(?:is|:|=|-)?\s*["'`]?([A-Za-z0-9][A-Za-z0-9_\-\. ]{1,29})/i
    );
    const console_ = /(playstation\s*5|\bps5\b)/i.test(block)
      ? "PS5"
      : /(playstation\s*4|\bps4\b)/i.test(block)
      ? "PS4"
      : null;
    const accessType = /(primary|master)/i.test(block)
      ? "Primary"
      : /(secondary)/i.test(block)
      ? "Secondary"
      : /(full\s*(access|slot)?|all\s*users)/i.test(block)
      ? "Full"
      : null;

    const purchasePrice =
      toNumber(firstMatch(block, /(?:price|cost|rate)\s*(?:is|of|:|=|-)?\s*(?:₹|rs\.?|inr)?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i)) ??
      toNumber(firstMatch(block, /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i));
    const amountPaid = toNumber(firstMatch(block, /(?:paid|payment|advance|amount\s*paid)\s*(?:is|of|:|=|-)?\s*(?:₹|rs\.?|inr)?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i));

    const phoneMatch = block.match(PHONE_RE);
    const sellerContact = phoneMatch ? normPhone(phoneMatch[0]) : null;

    const sellerName = firstMatch(block, /(?:seller|source|bought\s*from|from)\s*(?:is|:|=|-)?\s*(@?[A-Za-z0-9_.\-]{2,40})/i);
    const gameId = (block.match(/\b(PPSA|CUSA|PCSA|EP)\s?\d{4,7}\b/i) ?? [null])[0]?.replace(/\s/g, "").toUpperCase() ?? null;

    let gameName: string | null = null;
    const lower = block.toLowerCase();
    for (const g of knownGames) {
      if (g && lower.includes(g.toLowerCase())) { gameName = g; break; }
    }
    if (!gameName) {
      gameName = firstMatch(block, /(?:game|title)\s*(?:is|of|:|=|-)?\s*([^\n,;|]{2,60})/i);
    }

    return {
      id: `row-${i}-${Math.random().toString(36).slice(2, 8)}`,
      gameName,
      gameId,
      console: console_,
      accessType,
      sellerName,
      sellerContact,
      purchaseDate: toIsoDate(block),
      purchasePrice,
      amountPaid: amountPaid ?? purchasePrice,
      loginEmail,
      password,
      psnProfileName,
      notes: null,
      raw: block,
    };
  });
}

export function parseOrders(text: string, knownGames: string[]): OrderRecord[] {
  return splitBlocks(text).map((block, i) => {
    const emails = block.match(GLOBAL_EMAIL_RE) ?? [];
    const matchEmail = emails[0] ?? null;
    const matchCode = (block.match(/\bHD-\d{4,6}\b/i) ?? [null])[0]?.toUpperCase() ?? null;
    const matchProfile = firstMatch(
      block,
      /(?:psn(?:\s*(?:profile|id|name))?|profile|gamer\s*tag|online\s*id)\s*(?:name)?\s*(?:is|:|=|-)?\s*["'`]?([A-Za-z0-9][A-Za-z0-9_\-\. ]{1,29})/i
    );
    const orderId = firstMatch(block, /(?:order\s*(?:id|no|number|#)?|ord)\s*(?:is|:|=|-)?\s*#?([A-Za-z0-9\-_/]{3,})/i);
    const matchCodeFixed = matchCode && orderId && matchCode.toLowerCase() === orderId.toLowerCase() ? null : matchCode;
    const customerName = firstMatch(block, /(?:customer|buyer|name|cust)\s*(?:is|:|=|-)?\s*([A-Za-z][A-Za-z .]{1,40})/i);

    const phoneMatch = block.match(PHONE_RE);
    const whatsapp = phoneMatch ? normPhone(phoneMatch[0]) : null;

    const amountReceived =
      toNumber(firstMatch(block, /(?:amount|amt|received|price|total|collection|paid)\s*(?:is|of|:|=|-)?\s*(?:₹|rs\.?|inr)?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i)) ??
      toNumber(firstMatch(block, /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i));

    const accessType = /(primary|master)/i.test(block)
      ? "Primary"
      : /(secondary)/i.test(block)
      ? "Secondary"
      : /(full)/i.test(block)
      ? "Full"
      : null;

    let gameName: string | null = null;
    const lower = block.toLowerCase();
    for (const g of knownGames) {
      if (g && lower.includes(g.toLowerCase())) { gameName = g; break; }
    }

    return {
      id: `row-${i}-${Math.random().toString(36).slice(2, 8)}`,
      matchEmail,
      matchProfile,
      matchCode: matchCodeFixed,
      gameName,
      customerName,
      whatsapp,
      orderId,
      amountReceived,
      assignmentDate: toIsoDate(block),
      accessType,
      notes: null,
      raw: block,
    };
  });
}
