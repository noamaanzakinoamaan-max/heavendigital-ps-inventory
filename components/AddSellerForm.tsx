"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSeller } from "@/app/(app)/sellers/actions";
import { Loader2, Plus, Truck, X } from "lucide-react";

export default function AddSellerForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", contact: "", email: "", notes: "" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  if (!open) {
    return (
      <button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Seller</button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          try {
            await createSeller(form);
            setForm({ name: "", contact: "", email: "", notes: "" });
            setOpen(false);
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed");
          }
        });
      }}
      className="card w-full max-w-2xl space-y-3 p-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300"><Truck className="h-4 w-4 text-brand" /> New Seller</h2>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-muted hover:bg-panel2 hover:text-zinc-200"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Seller name *" required value={form.name} onChange={set("name")} />
        <input className="input" placeholder="WhatsApp / contact" value={form.contact} onChange={set("contact")} />
        <input className="input sm:col-span-2" type="email" placeholder="Email (optional)" value={form.email} onChange={set("email")} />
        <input className="input sm:col-span-2" placeholder="Notes (optional)" value={form.notes} onChange={set("notes")} />
      </div>
      {error && <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-400">{error}</p>}
      <button type="submit" disabled={pending} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save Seller</button>
    </form>
  );
}
