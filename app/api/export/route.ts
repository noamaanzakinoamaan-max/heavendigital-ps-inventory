import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { createClient, getUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Credential columns are ALWAYS excluded. Nothing here selects password_enc.

type Row = Record<string, unknown>;

const TABLE_DEFS: Record<string, { label: string; load: (s: Awaited<ReturnType<typeof createClient>>) => Promise<Row[]> }> = {
  accounts: {
    label: "Accounts",
    load: async (s) => {
      const { data, error } = await s.from("accounts_safe").select("*").order("account_code");
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => ({
        "Account ID": a.account_code,
        "Game": a.game_name,
        "Game ID": a.game_code,
        "Console": a.console,
        "Access Type": a.access_type,
        "Seller": a.seller_name,
        "Seller Contact": a.seller_contact,
        "Purchase Date": a.purchase_date,
        "Purchase Price": a.purchase_price,
        "Amount Paid to Seller": a.amount_paid,
        "Pending to Seller": Number(a.purchase_price ?? 0) - Number(a.amount_paid ?? 0),
        "Login Email": a.login_email,
        "PSN Profile Name": a.psn_profile_name,
        "Verification": a.verification_status,
        "Status": a.status,
        "Notes": a.notes,
        "Created": a.created_at,
      }));
    },
  },
  profit: {
    label: "Profit Report",
    load: async (s) => {
      const { data, error } = await s.from("account_profit").select("*").order("account_code");
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => ({
        "Account ID": a.account_code,
        "Game": a.game_name,
        "PSN Profile Name": a.psn_profile_name,
        "Login Email": a.login_email,
        "Purchase Price": a.purchase_price,
        "Amount Paid to Seller": a.amount_paid,
        "Revenue": a.revenue,
        "Gross Profit": a.gross_profit,
        "Assignments": a.assignment_count,
      }));
    },
  },
  assignments: {
    label: "Customer Assignments",
    load: async (s) => {
      const { data, error } = await s
        .from("assignments")
        .select("*, accounts(account_code, game_name, psn_profile_name)")
        .order("assignment_date", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => {
        const acct = (a as unknown as { accounts?: Row | null }).accounts ?? {};
        return {
          "Assigned On": a.assignment_date,
          "Account ID": acct.account_code ?? null,
          "Game": acct.game_name ?? null,
          "PSN Profile Name": acct.psn_profile_name ?? null,
          "Customer": a.customer_name,
          "WhatsApp": a.whatsapp,
          "Order ID": a.order_id,
          "Amount Received": a.amount_received,
          "Access Type": a.access_type,
          "Status": a.status,
          "Notes": a.notes,
        };
      });
    },
  },
  customers: {
    label: "Customers",
    load: async (s) => {
      const { data, error } = await s.from("customers").select("*").order("name");
      if (error) throw new Error(error.message);
      return (data ?? []).map((c) => ({
        "Name": c.name,
        "WhatsApp": c.whatsapp,
        "Email": c.email,
        "Notes": c.notes,
        "Created": c.created_at,
      }));
    },
  },
  sellers: {
    label: "Sellers",
    load: async (s) => {
      const { data: summary, error } = await s.from("seller_summary").select("*").order("name");
      if (error) throw new Error(error.message);
      const { data: details } = await s.from("sellers").select("name, email, notes");
      const detailMap = new Map((details ?? []).map((d) => [d.name as string, d]));
      return (summary ?? []).map((s2) => ({
        "Seller": s2.name,
        "Contact": s2.contact,
        "Email": detailMap.get(s2.name as string)?.email ?? null,
        "Accounts Bought": s2.account_count,
        "Total Spending": s2.total_spending,
        "Total Paid": s2.total_paid,
        "Pending Payment": s2.pending,
        "Notes": detailMap.get(s2.name as string)?.notes ?? null,
      }));
    },
  },
  payments: {
    label: "Seller Payments",
    load: async (s) => {
      const { data, error } = await s
        .from("payments")
        .select("*, sellers(name), accounts(account_code)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        "Created": p.created_at,
        "Seller": (p as unknown as { sellers?: { name?: string } | null }).sellers?.name ?? null,
        "Account ID": (p as unknown as { accounts?: { account_code?: string } | null }).accounts?.account_code ?? null,
        "Amount": p.amount,
        "Paid": p.paid,
        "Status": p.status,
        "Paid At": p.paid_at,
      }));
    },
  },
};

function toCsv(rows: Row[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(",")];
  for (const r of rows) lines.push(headers.map((h) => esc(r[h])).join(","));
  return lines.join("\r\n");
}

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const table = url.searchParams.get("table") ?? "";
  const format = (url.searchParams.get("format") ?? "xlsx").toLowerCase();
  const def = TABLE_DEFS[table];
  if (!def) return NextResponse.json({ error: `Unknown table '${table}'` }, { status: 400 });
  if (format !== "csv" && format !== "xlsx") return NextResponse.json({ error: "format must be csv or xlsx" }, { status: 400 });

  const supabase = await createClient();
  const rows = await def.load(supabase);

  await supabase.from("audit_log").insert({
    actor: user.email ?? "unknown",
    action: "export",
    entity: table,
    entity_id: null,
    detail: { format, row_count: rows.length },
  });

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const filename = `heavendigital-${table}-${stamp}.${format}`;

  if (format === "csv") {
    const csv = "﻿" + toCsv(rows);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = Object.keys(rows[0] ?? { col: "" }).map((k) => ({ wch: Math.max(12, Math.min(40, k.length + 4)) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, def.label.slice(0, 31));
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
