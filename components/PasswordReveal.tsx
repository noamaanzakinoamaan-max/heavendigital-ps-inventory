"use client";

import { useState } from "react";
import { Eye, EyeOff, Copy, Check, Loader2, ShieldAlert } from "lucide-react";

export default function PasswordReveal({ accountId, accountCode }: { accountId: string; accountCode: string }) {
  const [password, setPassword] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reveal() {
    if (password) { setPassword(null); setError(null); return; }
    if (!window.confirm(`Reveal password for ${accountCode}?\nThis event is written to the audit log.`)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reveal-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reveal password");
      setPassword(data.password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reveal password");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <code className="flex-1 truncate rounded-lg border border-line bg-panel2 px-3 py-2 font-mono text-sm text-zinc-100">
          {password ?? "••••••••••••"}
        </code>
        <button onClick={reveal} disabled={loading} className="btn-ghost h-9 w-9 !px-0" title={password ? "Hide" : "Reveal (logged)"}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : password ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
        {password && (
          <button onClick={copy} className="btn-ghost h-9 w-9 !px-0" title="Copy">
            {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
      <p className="mt-1 flex items-center gap-1 text-[10px] text-zinc-600">
        <ShieldAlert className="h-3 w-3" /> Revealing a password writes an audit-log entry.
      </p>
    </div>
  );
}
