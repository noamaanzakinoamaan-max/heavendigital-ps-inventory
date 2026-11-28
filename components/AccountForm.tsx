"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAccount, updateAccount, type AccountInput } from "@/app/(app)/accounts/actions";
import { Loader2, Save } from "lucide-react";

const CONSOLES = ["PS5", "PS4", "PS4/PS5"];
const ACCESS = ["Primary", "Secondary", "Full"];
const VERIFICATION = ["Unverified", "Verified", "Failed"];
const STATUSES = ["Available", "Partial", "Sold Out", "Locked", "Banned", "Refunded"];

export interface AccountFormInitial extends Partial<AccountInput> {
  id?: string;
}

export default function AccountForm({
  initial,
  games,
  sellers,
}: {
  initial?: AccountFormInitial;
  games: { name: string; game_id: string | null }[];
  sellers: { name: string; contact: string | null }[];
}) {
  const router = useRouter();
  const isEdit = !!initial?.id;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    gameName: initial?.gameName ?? "",
    gameId: initial?.gameId ?? "",
    console_: initial?.console_ ?? "PS5",
    accessType: initial?.accessType ?? "Primary",
    sellerName: initial?.sellerName ?? "",
    sellerContact: initial?.sellerContact ?? "",
    sellerEmail: initial?.sellerEmail ?? "",
    purchaseDate: initial?.purchaseDate ?? new Date().toISOString().slice(0, 10),
    purchasePrice: String(initial?.purchasePrice ?? ""),
    amountPaid: String(initial?.amountPaid ?? ""),
    loginEmail: initial?.loginEmail ?? "",
    password: "",
    psnProfileName: initial?.psnProfileName ?? "",
    verificationStatus: initial?.verificationStatus ?? "Unverified",
    status: initial?.status ?? "Available",
    notes: initial?.notes ?? "",
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  function onGameNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const match = games.find((g) => g.name.toLowerCase() === v.toLowerCase());
    setForm((f) => ({ ...f, gameName: v, gameId: match?.game_id ?? f.gameId }));
  }

  function onSellerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const match = sellers.find((s) => s.name.toLowerCase() === v.toLowerCase());
    setForm((f) => ({ ...f, sellerName: v, sellerContact: match?.contact ?? f.sellerContact }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload: AccountInput = {
      gameName: form.gameName,
      gameId: form.gameId,
      console_: form.console_,
      accessType: form.accessType,
      sellerName: form.sellerName,
      sellerContact: form.sellerContact,
      sellerEmail: form.sellerEmail,
      purchaseDate: form.purchaseDate,
      purchasePrice: Number(form.purchasePrice) || 0,
      amountPaid: form.amountPaid === "" ? Number(form.purchasePrice) || 0 : Number(form.amountPaid) || 0,
      loginEmail: form.loginEmail,
      password: form.password,
      psnProfileName: form.psnProfileName,
      verificationStatus: form.verificationStatus,
      status: form.status,
      notes: form.notes,
    };
    startTransition(async () => {
      try {
        const res = isEdit
          ? await updateAccount(initial!.id!, payload)
          : await createAccount(payload);
        router.push(`/accounts/${res.id}`);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Save failed");
      }
    });
  }

  const input = "input";
  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
          <span className="h-4 w-1 rounded bg-brand" /> Game
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="gameName">Game Name *</label>
            <input id="gameName" className={input} required list="games-list" value={form.gameName} onChange={onGameNameChange} placeholder="EA Sports FC 25" />
            <datalist id="games-list">
              {games.map((g) => <option key={g.name} value={g.name} />)}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="gameId">Game ID (PSN Title ID)</label>
            <input id="gameId" className={`${input} font-mono`} value={form.gameId} onChange={set("gameId")} placeholder="PPSA01646" />
          </div>
          <div>
            <label className="label" htmlFor="console">Console</label>
            <select id="console" className={input} value={form.console_} onChange={set("console_")}>
              {CONSOLES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="accessType">Access Type</label>
            <select id="accessType" className={input} value={form.accessType} onChange={set("accessType")}>
              {ACCESS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
          <span className="h-4 w-1 rounded bg-brand" /> Purchase &amp; Seller
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="sellerName">Seller Name</label>
            <input id="sellerName" className={input} list="sellers-list" value={form.sellerName} onChange={onSellerChange} placeholder="Telegram: psdeals_mumbai" />
            <datalist id="sellers-list">
              {sellers.map((s) => <option key={s.name} value={s.name} />)}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="sellerContact">Seller Contact / WhatsApp</label>
            <input id="sellerContact" className={input} value={form.sellerContact} onChange={set("sellerContact")} placeholder="+91 98765 43210" />
          </div>
          <div>
            <label className="label" htmlFor="sellerEmail">Seller Email</label>
            <input id="sellerEmail" className={input} type="email" value={form.sellerEmail} onChange={set("sellerEmail")} placeholder="seller@example.com" />
          </div>
          <div>
            <label className="label" htmlFor="purchaseDate">Purchase Date</label>
            <input id="purchaseDate" className={input} type="date" value={form.purchaseDate} onChange={set("purchaseDate")} />
          </div>
          <div>
            <label className="label" htmlFor="purchasePrice">Purchase Price (₹) *</label>
            <input id="purchasePrice" className={input} type="number" min="0" step="0.01" required value={form.purchasePrice} onChange={set("purchasePrice")} placeholder="850" />
          </div>
          <div>
            <label className="label" htmlFor="amountPaid">Amount Paid to Seller (₹)</label>
            <input id="amountPaid" className={input} type="number" min="0" step="0.01" value={form.amountPaid} onChange={set("amountPaid")} placeholder="Leave blank = full price" />
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
          <span className="h-4 w-1 rounded bg-brand" /> Account Credentials
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="loginEmail">Login ID / Email *</label>
            <input id="loginEmail" className={`${input} font-mono`} required type="text" autoComplete="off" value={form.loginEmail} onChange={set("loginEmail")} placeholder="buyer123@gmail.com" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password {isEdit ? "(blank = keep current)" : "*"}</label>
            <input id="password" className={`${input} font-mono`} type="password" required={!isEdit} autoComplete="new-password" value={form.password} onChange={set("password")} placeholder={isEdit ? "••••••••  (unchanged)" : "Seller-provided password"} />
            <p className="mt-1 text-[10px] text-zinc-600">Stored with AES-256-GCM encryption. Never shown in exports or logs.</p>
          </div>
          <div>
            <label className="label" htmlFor="psnProfileName">PSN Profile Name</label>
            <input id="psnProfileName" className={input} value={form.psnProfileName} onChange={set("psnProfileName")} placeholder="ShooterX_77 (from your PS5)" />
            <p className="mt-1 text-[10px] text-zinc-600">This is a separate searchable field — you can fill it after verifying on your console.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="verificationStatus">Verification</label>
              <select id="verificationStatus" className={input} value={form.verificationStatus} onChange={set("verificationStatus")}>
                {VERIFICATION.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="status">Account Status</label>
              <select id="status" className={input} value={form.status} onChange={set("status")}>
                {STATUSES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="notes">Notes</label>
          <textarea id="notes" className={`${input} min-h-[72px]`} value={form.notes} onChange={set("notes")} placeholder="e.g. Seller said password will never change. Keep 5 slots." />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-400">{error}</p>}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isEdit ? "Save Changes" : "Add Account"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
