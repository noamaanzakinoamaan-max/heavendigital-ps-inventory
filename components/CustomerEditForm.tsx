"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCustomer } from "@/app/(app)/settings/actions";
import { Loader2, Save } from "lucide-react";

export default function CustomerEditForm({ customer }: { customer: { id: string; name: string; whatsapp: string | null; email: string | null; notes: string | null } }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: customer.name,
    whatsapp: customer.whatsapp ?? "",
    email: customer.email ?? "",
    notes: customer.notes ?? "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setSaved(false);
        startTransition(async () => {
          try {
            await updateCustomer(customer.id, form);
            setSaved(true);
            router.refresh();
            setTimeout(() => setSaved(false), 2000);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed");
          }
        });
      }}
      className="card space-y-3 p-5"
    >
      <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Customer Details</h2>
      <input className="input" placeholder="Name *" required value={form.name} onChange={set("name")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="WhatsApp" value={form.whatsapp} onChange={set("whatsapp")} />
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={set("email")} />
      </div>
      <input className="input" placeholder="Notes" value={form.notes} onChange={set("notes")} />
      {error && <p className="text-[11px] text-red-400">{error}</p>}
      <button type="submit" disabled={pending} className="btn-primary"><Save className="h-4 w-4" />{saved ? "Saved ✓" : pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
