"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recordSellerPayment } from "@/app/(app)/sellers/actions";
import { Loader2, IndianRupee } from "lucide-react";

export default function RecordPaymentForm({
  sellerId,
  accounts,
}: {
  sellerId: string;
  accounts: { id: string; account_code: string; game_name: string; purchase_price: number }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [paid, setPaid] = useState("");
  const [status, setStatus] = useState("Paid");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (accountId && !paid && !amount) {
          const acct = accounts.find((a) => a.id === accountId);
          if (acct) setAmount(String(acct.purchase_price));
        }
        startTransition(async () => {
          try {
            await recordSellerPayment({
              sellerId,
              accountId: accountId || null,
              amount: Number(amount) || Number(accounts.find((a) => a.id === accountId)?.purchase_price ?? 0),
              paid: Number(paid || amount) || 0,
              status,
              paidAt: paidAt || null,
            });
            setAccountId(""); setAmount(""); setPaid(""); setStatus("Paid");
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed");
          }
        });
      }}
      className="card-inner space-y-3 p-4"
    >
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Record Payment to Seller</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <select className="input sm:col-span-2" value={accountId} onChange={(e) => {
          setAccountId(e.target.value);
          const acct = accounts.find((a) => a.id === e.target.value);
          if (acct) { setAmount(String(acct.purchase_price)); setPaid(String(acct.purchase_price)); }
        }}>
          <option value="">General payment (not tied to one account)</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.account_code} · {a.game_name} · ₹{a.purchase_price}</option>
          ))}
        </select>
        <input className="input" type="number" min="0" step="0.01" placeholder="Invoice / total amount ₹" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <input className="input" type="number" min="0" step="0.01" placeholder="Paid now ₹" value={paid} onChange={(e) => setPaid(e.target.value)} />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>Paid</option><option>Partial</option><option>Pending</option>
        </select>
        <input className="input" type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
      </div>
      {error && <p className="text-[11px] text-red-400">{error}</p>}
      <button type="submit" disabled={pending} className="btn-primary"><IndianRupee className="h-4 w-4" />{pending ? "Saving…" : "Save Payment"}</button>
    </form>
  );
}
