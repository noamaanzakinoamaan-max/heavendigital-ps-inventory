"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addAssignment } from "@/app/(app)/accounts/actions";
import { Loader2, UserPlus } from "lucide-react";

export default function AssignmentForm({ accountId, accountCode, gameName }: { accountId: string; accountCode: string; gameName: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerName: "",
    whatsapp: "",
    orderId: "",
    amountReceived: "",
    assignmentDate: new Date().toISOString().slice(0, 10),
    accessType: "Primary",
    notes: "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary w-full">
        <UserPlus className="h-4 w-4" /> Assign Customer
      </button>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await addAssignment(accountId, {
          customerName: form.customerName,
          whatsapp: form.whatsapp,
          orderId: form.orderId,
          amountReceived: Number(form.amountReceived) || 0,
          assignmentDate: form.assignmentDate,
          accessType: form.accessType,
          status: "Active",
          notes: form.notes,
        });
        setForm({ customerName: "", whatsapp: "", orderId: "", amountReceived: "", assignmentDate: new Date().toISOString().slice(0, 10), accessType: "Primary", notes: "" });
        setOpen(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to add assignment");
      }
    });
  }

  return (
    <form onSubmit={submit} className="card-inner space-y-3 p-4">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted">New assignment · {accountCode}</div>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted hover:text-zinc-200">Close ✕</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="custName">Customer Name *</label>
          <input id="custName" className="input" required value={form.customerName} onChange={set("customerName")} placeholder="Rahul Sharma" autoFocus />
        </div>
        <div>
          <label className="label" htmlFor="wa">WhatsApp Number</label>
          <input id="wa" className="input" value={form.whatsapp} onChange={set("whatsapp")} placeholder="+91 98XXX XXXXX" />
        </div>
        <div>
          <label className="label" htmlFor="orderId">Order ID</label>
          <input id="orderId" className="input" value={form.orderId} onChange={set("orderId")} placeholder="HD-2024-0117" />
        </div>
        <div>
          <label className="label" htmlFor="amount">Amount Received (₹)</label>
          <input id="amount" className="input" type="number" min="0" step="0.01" value={form.amountReceived} onChange={set("amountReceived")} placeholder="499" />
        </div>
        <div>
          <label className="label" htmlFor="adate">Assignment Date</label>
          <input id="adate" className="input" type="date" value={form.assignmentDate} onChange={set("assignmentDate")} />
        </div>
        <div>
          <label className="label" htmlFor="atype">Access Type</label>
          <select id="atype" className="input" value={form.accessType} onChange={set("accessType")}>
            <option>Primary</option><option>Secondary</option><option>Full</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="anotes">Notes</label>
        <input id="anotes" className="input" value={form.notes} onChange={set("notes")} placeholder="Delivered via WhatsApp at 9pm" />
      </div>
      {error && <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-400">{error}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
        Add Assignment (same account — {gameName})
      </button>
    </form>
  );
}
