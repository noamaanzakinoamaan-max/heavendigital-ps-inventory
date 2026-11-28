"use client";

import { useMemo, useState } from "react";
import { Loader2, Wand2, Upload, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";

type Mode = "auto" | "purchase" | "order";

interface PurchaseRow {
  id: string;
  gameName: string | null;
  gameId: string | null;
  console: string | null;
  accessType: string | null;
  sellerName: string | null;
  sellerContact: string | null;
  purchaseDate: string | null;
  purchasePrice: number | null;
  amountPaid: number | null;
  loginEmail: string | null;
  password: string | null;
  psnProfileName: string | null;
  raw: string;
  action: "create" | "update" | "skip" | "create_anyway";
  existingId?: string | null;
  dupCode?: string | null;
}

interface OrderRow {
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
  raw: string;
  accountId: string | null;
  action: "create" | "skip";
  dup?: boolean;
}

const PLACEHOLDER = `Paste seller message or customer order, e.g.:

Seller: @psdeals_mumbai
Game: EA Sports FC 25 — PS5, Primary
ID: rahul.fc25@gmail.com  Pass: FCcol@2025#x
PSN Profile: StrikerRahul_
Price: ₹850, paid full. 28/11/2026

Or: Order #HD-0117 — Customer: Aman Verma, 98765 43210, amount ₹499, God of War PS5, profile StrikerRahul_`;

const CONSOLES = ["", "PS5", "PS4", "PS4/PS5"];
const ACCESS = ["", "Primary", "Secondary", "Full"];

export default function ImportClient({
  games,
  existingAccounts,
  existingOrderIds,
}: {
  games: { name: string; game_id: string | null }[];
  existingAccounts: { id: string; code: string; email: string; game: string; profile: string | null }[];
  existingOrderIds: string[];
}) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("auto");
  const [extracting, setExtracting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedMode, setResolvedMode] = useState<"purchase" | "order" | null>(null);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [result, setResult] = useState<{ created: number; updated: number; skipped: { index: number; reason: string }[] } | null>(null);
  const [rawOpen, setRawOpen] = useState<Record<string, boolean>>({});

  const accountOptions = useMemo(
    () => existingAccounts.map((a) => ({ value: a.id, label: `${a.code} · ${a.game}${a.profile ? ` · ${a.profile}` : ""}` })),
    [existingAccounts]
  );

  const orderIdSet = useMemo(() => new Set(existingOrderIds.map((o) => o.toLowerCase())), [existingOrderIds]);

  function findDuplicate(email: string | null, game: string | null) {
    if (!email || !game) return null;
    const e = email.trim().toLowerCase();
    const g = game.trim().toLowerCase();
    const hit = existingAccounts.find((a) => a.email.toLowerCase() === e && a.game.toLowerCase() === g);
    return hit ?? null;
  }

  function matchAccountForOrder(r: { matchCode: string | null; matchEmail: string | null; matchProfile: string | null }) {
    if (r.matchCode) {
      const hit = existingAccounts.find((a) => a.code.toLowerCase() === r.matchCode!.toLowerCase());
      if (hit) return hit.id;
    }
    if (r.matchEmail) {
      const hit = existingAccounts.find((a) => a.email.toLowerCase() === r.matchEmail!.toLowerCase());
      if (hit) return hit.id;
    }
    if (r.matchProfile) {
      const hit = existingAccounts.find((a) => (a.profile ?? "").toLowerCase() === r.matchProfile!.toLowerCase().trim());
      if (hit) return hit.id;
    }
    return null;
  }

  async function extract() {
    setExtracting(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Extraction failed");

      setResolvedMode(data.mode);
      if (data.mode === "purchase") {
        setPurchases(
          (data.records as Omit<PurchaseRow, "action" | "existingId" | "dupCode">[]).map((r) => {
            const dup = findDuplicate(r.loginEmail, r.gameName);
            return { ...r, action: dup ? "skip" : "create", existingId: dup?.id ?? null, dupCode: dup?.code ?? null };
          })
        );
        setOrders([]);
      } else {
        setOrders(
          (data.records as Omit<OrderRow, "accountId" | "action" | "dup">[]).map((r) => ({
            ...r,
            accountId: matchAccountForOrder(r),
            dup: !!(r.orderId && orderIdSet.has(r.orderId.toLowerCase())),
            action: r.orderId && orderIdSet.has(r.orderId.toLowerCase()) ? "skip" : "create",
          }))
        );
        setPurchases([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed");
    } finally {
      setExtracting(false);
    }
  }

  async function doImport() {
    setImporting(true);
    setError(null);
    setResult(null);
    try {
      const rows = resolvedMode === "purchase" ? purchases : orders;
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: resolvedMode, rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  const setPurchase = (id: string, patch: Partial<PurchaseRow>) =>
    setPurchases((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const setOrder = (id: string, patch: Partial<OrderRow>) =>
    setOrders((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const records = resolvedMode === "purchase" ? purchases : orders;
  const pendingCount = records.filter((r) => r.action !== "skip").length;

  return (
    <div className="space-y-4">
      {/* Paste area */}
      <div className="card p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="label mb-0" htmlFor="paste">Paste here</label>
          <div className="flex items-center gap-1 rounded-lg border border-line bg-panel2 p-1 text-[11px] font-semibold">
            {([
              ["auto", "Auto-detect"],
              ["purchase", "Purchases (buying)"],
              ["order", "Customer Orders"],
            ] as [Mode, string][]).map(([m, label]) => (
              <button key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1.5 transition ${mode === m ? "bg-brand text-white" : "text-muted hover:text-zinc-200"}`}>{label}</button>
            ))}
          </div>
        </div>
        <textarea id="paste" value={text} onChange={(e) => setText(e.target.value)} placeholder={PLACEHOLDER} className="input min-h-[160px] font-mono text-[12px] leading-relaxed" spellCheck={false} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button onClick={extract} disabled={extracting || !text.trim()} className="btn-primary">
            {extracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            Extract Records
          </button>
          <span className="text-[10px] text-zinc-600">Processed locally on the server — pasted credentials never leave HeavenDigital infrastructure.</span>
        </div>
        {error && <p className="mt-3 rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-400">{error}</p>}
      </div>

      {/* Preview */}
      {resolvedMode === "purchase" && purchases.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Preview — {purchases.length} purchase record{purchases.length === 1 ? "" : "s"}</h2>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-yellow-400">Duplicates default to Skip — nothing overwrites silently</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-xs">
              <thead className="bg-panel2">
                <tr>
                  <th className="th">#</th><th className="th">Game</th><th className="th">Game ID</th><th className="th">Login Email</th><th className="th">Password</th><th className="th">PSN Profile</th><th className="th">Console</th><th className="th">Access</th><th className="th">Seller</th><th className="th">Date</th><th className="th">Price</th><th className="th">Paid</th><th className="th">Action</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((r, i) => (
                  <tr key={r.id} className={`row ${r.dupCode ? "bg-yellow-950/10" : ""}`}>
                    <td className="td">
                      <button className="flex items-center gap-1 text-zinc-500 hover:text-zinc-200" onClick={() => setRawOpen({ ...rawOpen, [r.id]: !rawOpen[r.id] })} title="Toggle raw text">
                        {rawOpen[r.id] ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}{i + 1}
                      </button>
                      {r.dupCode && <span className="mt-1 block whitespace-nowrap text-[9px] font-bold text-yellow-500">DUP {r.dupCode}</span>}
                    </td>
                    <td className="td"><input className="input w-44 !py-1" list="games-dl" value={r.gameName ?? ""} onChange={(e) => setPurchase(r.id, { gameName: e.target.value })} /></td>
                    <td className="td"><input className="input w-24 !py-1 font-mono" value={r.gameId ?? ""} onChange={(e) => setPurchase(r.id, { gameId: e.target.value })} placeholder="PPSA…" /></td>
                    <td className="td"><input className="input w-44 !py-1 font-mono" value={r.loginEmail ?? ""} onChange={(e) => setPurchase(r.id, { loginEmail: e.target.value })} /></td>
                    <td className="td"><input className="input w-32 !py-1 font-mono" value={r.password ?? ""} onChange={(e) => setPurchase(r.id, { password: e.target.value })} /></td>
                    <td className="td"><input className="input w-32 !py-1" value={r.psnProfileName ?? ""} onChange={(e) => setPurchase(r.id, { psnProfileName: e.target.value })} /></td>
                    <td className="td"><select className="input w-20 !py-1" value={r.console ?? ""} onChange={(e) => setPurchase(r.id, { console: e.target.value || null })}>{CONSOLES.map((c) => <option key={c} value={c}>{c || "—"}</option>)}</select></td>
                    <td className="td"><select className="input w-24 !py-1" value={r.accessType ?? ""} onChange={(e) => setPurchase(r.id, { accessType: e.target.value || null })}>{ACCESS.map((c) => <option key={c} value={c}>{c || "—"}</option>)}</select></td>
                    <td className="td"><input className="input w-28 !py-1" value={r.sellerName ?? ""} onChange={(e) => setPurchase(r.id, { sellerName: e.target.value })} /></td>
                    <td className="td"><input className="input w-28 !py-1" type="date" value={r.purchaseDate ?? ""} onChange={(e) => setPurchase(r.id, { purchaseDate: e.target.value })} /></td>
                    <td className="td"><input className="input w-20 !py-1" type="number" min="0" value={r.purchasePrice ?? ""} onChange={(e) => setPurchase(r.id, { purchasePrice: Number(e.target.value) })} /></td>
                    <td className="td"><input className="input w-20 !py-1" type="number" min="0" value={r.amountPaid ?? ""} onChange={(e) => setPurchase(r.id, { amountPaid: Number(e.target.value) })} /></td>
                    <td className="td">
                      <select className={`input w-32 !py-1 ${r.action === "skip" ? "text-yellow-400" : r.action === "update" ? "text-sky-400" : ""}`} value={r.action} onChange={(e) => setPurchase(r.id, { action: e.target.value as PurchaseRow["action"] })}>
                        {r.dupCode ? (
                          <>
                            <option value="skip">Skip duplicate</option>
                            <option value="update">Update existing</option>
                            <option value="create_anyway">Create anyway</option>
                          </>
                        ) : (
                          <>
                            <option value="create">Create account</option>
                            <option value="skip">Skip</option>
                          </>
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <datalist id="games-dl">{games.map((g) => <option key={g.name} value={g.name} />)}</datalist>
          </div>
          {purchases.some((r) => rawOpen[r.id]) && (
            <div className="border-t border-line p-3 font-mono text-[10px] leading-relaxed text-zinc-500">
              {purchases.filter((r) => rawOpen[r.id]).map((r) => <pre key={r.id} className="mb-2 whitespace-pre-wrap">{r.raw}</pre>)}
            </div>
          )}
        </div>
      )}

      {resolvedMode === "order" && orders.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Preview — {orders.length} customer order{orders.length === 1 ? "" : "s"}</h2>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-yellow-400">Orders matching an existing Order ID are skipped</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-xs">
              <thead className="bg-panel2">
                <tr><th className="th">#</th><th className="th">Account</th><th className="th">Customer</th><th className="th">WhatsApp</th><th className="th">Order ID</th><th className="th">Amount ₹</th><th className="th">Date</th><th className="th">Access</th><th className="th">Action</th></tr>
              </thead>
              <tbody>
                {orders.map((r, i) => (
                  <tr key={r.id} className={`row ${r.dup ? "bg-yellow-950/10" : ""}`}>
                    <td className="td">{i + 1}{r.dup && <span className="mt-1 block text-[9px] font-bold text-yellow-500">DUP ORDER</span>}</td>
                    <td className="td">
                      <select className={`input w-56 !py-1 ${r.accountId ? "" : "border-red-800 text-red-400"}`} value={r.accountId ?? ""} onChange={(e) => setOrder(r.id, { accountId: e.target.value || null })}>
                        <option value="">— not matched —</option>
                        {accountOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      <span className="mt-0.5 block text-[9px] text-zinc-600">matched via {r.matchCode ? `code ${r.matchCode}` : r.matchEmail ? `email ${r.matchEmail}` : r.matchProfile ? `profile ${r.matchProfile}` : "not found"}</span>
                    </td>
                    <td className="td"><input className="input w-36 !py-1" value={r.customerName ?? ""} onChange={(e) => setOrder(r.id, { customerName: e.target.value })} placeholder="Name" /></td>
                    <td className="td"><input className="input w-32 !py-1" value={r.whatsapp ?? ""} onChange={(e) => setOrder(r.id, { whatsapp: e.target.value })} placeholder="+91…" /></td>
                    <td className="td"><input className="input w-28 !py-1 font-mono" value={r.orderId ?? ""} onChange={(e) => setOrder(r.id, { orderId: e.target.value, dup: orderIdSet.has(e.target.value.toLowerCase()) })} /></td>
                    <td className="td"><input className="input w-24 !py-1" type="number" min="0" value={r.amountReceived ?? ""} onChange={(e) => setOrder(r.id, { amountReceived: Number(e.target.value) })} /></td>
                    <td className="td"><input className="input w-28 !py-1" type="date" value={r.assignmentDate ?? ""} onChange={(e) => setOrder(r.id, { assignmentDate: e.target.value })} /></td>
                    <td className="td"><select className="input w-24 !py-1" value={r.accessType ?? ""} onChange={(e) => setOrder(r.id, { accessType: e.target.value || null })}>{ACCESS.map((c) => <option key={c} value={c}>{c || "—"}</option>)}</select></td>
                    <td className="td">
                      <select className="input w-24 !py-1" value={r.action} onChange={(e) => setOrder(r.id, { action: e.target.value as OrderRow["action"] })}>
                        <option value="create">Assign</option>
                        <option value="skip">Skip</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import bar */}
      {resolvedMode && records.length > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-xs text-muted">
            <span className="font-bold text-zinc-200">{pendingCount}</span> of {records.length} record{records.length === 1 ? "" : "s"} will be imported
            {result && (
              <span className="ml-2">
                → <span className="font-semibold text-green-400">{result.created} created{result.updated ? `, ${result.updated} updated` : ""}</span>
                {result.skipped.length > 0 && <span className="ml-1 font-semibold text-yellow-400">· {result.skipped.length} skipped</span>}
              </span>
            )}
          </div>
          <button onClick={doImport} disabled={importing || pendingCount === 0} className="btn-primary">
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Import {pendingCount} Record{pendingCount === 1 ? "" : "s"}
          </button>
        </div>
      )}

      {result && result.skipped.length > 0 && (
        <div className="card border-yellow-900/40 p-4">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-yellow-400"><AlertTriangle className="h-4 w-4" />Skipped rows</h3>
          <ul className="list-inside list-disc space-y-1 text-[11px] text-yellow-200/80">
            {result.skipped.map((s, i) => <li key={i}>Row {s.index + 1}: {s.reason}</li>)}
          </ul>
        </div>
      )}
      {result && result.skipped.length === 0 && (
        <div className="flex items-center gap-2 rounded-2xl border border-green-900/40 bg-green-950/20 p-4 text-xs font-semibold text-green-400"><CheckCircle2 className="h-4 w-4" />Everything imported cleanly. Check Accounts / Customers — the ledgers are already updated.</div>
      )}
    </div>
  );
}
