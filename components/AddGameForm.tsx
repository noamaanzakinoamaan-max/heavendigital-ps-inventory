"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGame } from "@/app/(app)/settings/actions";
import { Loader2, Plus } from "lucide-react";

export default function AddGameForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", gameId: "", console_: "PS5", region: "India" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          try {
            await createGame(form);
            setForm({ name: "", gameId: "", console_: "PS5", region: "India" });
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed");
          }
        });
      }}
      className="flex flex-wrap items-end gap-2"
    >
      <div className="min-w-[180px] flex-1"><label className="label" htmlFor="gname">Game Name *</label><input id="gname" className="input" required value={form.name} onChange={set("name")} placeholder="God of War Ragnarök" /></div>
      <div><label className="label" htmlFor="gid">Game ID (PSN)</label><input id="gid" className="input w-36 font-mono" value={form.gameId} onChange={set("gameId")} placeholder="PPSA01418" /></div>
      <div><label className="label" htmlFor="gconsole">Console</label><select id="gconsole" className="input w-28" value={form.console_} onChange={set("console_")}><option>PS5</option><option>PS4</option><option>PS4/PS5</option></select></div>
      <div><label className="label" htmlFor="greg">Region</label><input id="greg" className="input w-24" value={form.region} onChange={set("region")} /></div>
      <button type="submit" disabled={pending} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Add</button>
      {error && <p className="w-full text-[11px] text-red-400">{error}</p>}
    </form>
  );
}
