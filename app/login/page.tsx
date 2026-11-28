"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Gamepad2, Mail, Lock, ShieldCheck, Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    const supabase = createClient();

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      setNotice("Account created. Check your inbox if email confirmation is enabled, then sign in.");
      setMode("signin");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setError(error.message);
    const next = params.get("next") || "/dashboard";
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 sm:p-8">
      <div className="mb-6 flex items-center gap-2 border-b border-line pb-4">
        <ShieldCheck className="h-4 w-4 text-brand" />
        <span className="text-sm font-semibold text-zinc-200">
          {mode === "signin" ? "Secure team sign-in" : "Create owner account"}
        </span>
      </div>

      <label className="label" htmlFor="email">Email</label>
      <div className="relative mb-4">
        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          className="input pl-10"
          placeholder="owner@heavendigital.in"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <label className="label" htmlFor="password">Password</label>
      <div className="relative mb-6">
        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          id="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          className="input pl-10"
          placeholder="••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-400">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-lg border border-green-900/60 bg-green-950/40 px-3 py-2 text-sm text-green-400">{notice}</p>
      )}

      <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : mode === "signin" ? "Sign In" : "Create Account"}
      </button>

      <button
        type="button"
        onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); setNotice(null); }}
        className="mt-4 w-full text-center text-xs text-muted transition hover:text-zinc-300"
      >
        {mode === "signin"
          ? "First time here? Create the owner account →"
          : "← Back to sign in"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-brand/10 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand shadow-glow">
            <Gamepad2 className="h-9 w-9 text-white" strokeWidth={1.8} />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Heaven<span className="text-brand">Digital</span>
          </h1>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.35em] text-muted">
            PS Account Inventory
          </p>
        </div>

        <Suspense fallback={<div className="card p-8 text-center text-sm text-muted">Loading…</div>}>
          <LoginForm />
        </Suspense>

        <p className="mt-6 text-center text-[11px] text-zinc-600">
          Passwords are stored encrypted (AES-256-GCM) and never appear in exports or logs.
        </p>
      </div>
    </div>
  );
}
