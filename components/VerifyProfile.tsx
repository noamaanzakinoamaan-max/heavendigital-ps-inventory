"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { verifyProfile, updateProfileName } from "@/app/(app)/accounts/actions";
import { BadgeCheck, Loader2, Pencil } from "lucide-react";

export default function VerifyProfile({
  accountId,
  currentProfile,
  isVerified,
}: {
  accountId: string;
  currentProfile: string | null;
  isVerified: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(currentProfile ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty = value.trim() !== (currentProfile ?? "").trim();

  function submit() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      try {
        if (isVerified) {
          await updateProfileName(accountId, value);
        } else {
          await verifyProfile(accountId, value);
        }
        setSaved(true);
        router.refresh();
        setTimeout(() => setSaved(false), 2000);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed");
      }
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="label mb-0" htmlFor="psnProfile">PSN Profile Name</label>
        {isVerified ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-400"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>
        ) : (
          <span className="text-[11px] font-bold text-yellow-400">Awaiting verification</span>
        )}
      </div>
      <div className="flex gap-2">
        <input
          id="psnProfile"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="input"
          placeholder="e.g. ShooterX_77"
          autoComplete="off"
        />
        <button onClick={submit} disabled={pending || !value.trim() || (!dirty && isVerified)} className="btn-primary shrink-0">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : isVerified ? <Pencil className="h-4 w-4" /> : <BadgeCheck className="h-4 w-4" />}
          <span className="hidden sm:inline">{isVerified ? (saved ? "Saved ✓" : "Update") : "Verify"}</span>
        </button>
      </div>
      {error && <p className="text-[11px] text-red-400">{error}</p>}
      <p className="text-[10px] text-zinc-600">
        {isVerified
          ? "Updating the profile name edits this same account — no duplicate is created."
          : "Log into this account on your PlayStation, confirm the PSN profile name, then mark Verified."}
      </p>
    </div>
  );
}
