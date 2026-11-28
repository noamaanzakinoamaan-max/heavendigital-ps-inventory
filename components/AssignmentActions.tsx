"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAssignmentStatus } from "@/app/(app)/accounts/actions";
import { Loader2 } from "lucide-react";

const OPTIONS = ["Active", "Refunded", "Removed", "Expired"];

export default function AssignmentActions({ assignmentId, accountId, status }: { assignmentId: string; accountId: string; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      {pending && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
      <select
        className="input w-28 !py-1.5 text-xs"
        value={status}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          if (next === status) return;
          if (!window.confirm(`Set assignment status to "${next}"? The assignment record is kept for history.`)) {
            e.target.value = status;
            return;
          }
          startTransition(async () => {
            await setAssignmentStatus(assignmentId, accountId, next);
            router.refresh();
          });
        }}
        aria-label="Assignment status"
      >
        {OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
