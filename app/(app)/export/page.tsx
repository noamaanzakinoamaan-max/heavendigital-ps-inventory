import Link from "next/link";
import {
  FileSpreadsheet, FileText, DatabaseBackup, ShieldCheck, ShieldAlert, Clock, ChevronRight,
} from "lucide-react";

const EXPORTS = [
  { key: "accounts", title: "Account Inventory", desc: "All accounts with game, seller, price, verification and status. Passwords are never included.", rows: "Accounts + profile names" },
  { key: "profit", title: "Profit Report", desc: "Per-account revenue, gross profit and assignment count.", rows: "Revenue & profit per account" },
  { key: "assignments", title: "Customer Assignments", desc: "Every assignment: customer, WhatsApp, order ID, amount received, status.", rows: "Full assignment history" },
  { key: "customers", title: "Customers", desc: "Customer names, WhatsApp numbers, emails and notes.", rows: "Customer directory" },
  { key: "sellers", title: "Sellers & Dues", desc: "Per-seller account count, spending, paid and pending dues.", rows: "Seller statement" },
  { key: "payments", title: "Seller Payments", desc: "Every payment made to sellers, linked to accounts.", rows: "Payment ledger" },
];

export default function ExportPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Export & <span className="text-brand">Backup</span></h1>
        <p className="text-xs text-muted">Download Excel or CSV at any time. Passwords are structurally excluded from every file produced here.</p>
      </div>

      <div className="card flex items-start gap-3 border-green-900/40 p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-green-400" />
        <div className="text-xs leading-relaxed text-zinc-300">
          <span className="font-bold text-green-400">Password-free guarantee:</span> exports read from <code className="rounded bg-panel2 px-1">accounts_safe</code> — a database view that does not contain the password column. Credential ciphertext never reaches your browser, CSV or Excel files, and every export is written to the audit log.
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {EXPORTS.map((e) => (
          <div key={e.key} className="card flex flex-col p-5">
            <h2 className="text-sm font-bold text-zinc-100">{e.title}</h2>
            <p className="mt-1 flex-1 text-[11px] leading-relaxed text-muted">{e.desc}</p>
            <div className="mt-4 flex items-center gap-2">
              <a href={`/api/export?table=${e.key}&format=xlsx`} className="btn-ghost h-9 !px-3 text-xs"><FileSpreadsheet className="h-4 w-4 text-green-400" />Excel</a>
              <a href={`/api/export?table=${e.key}&format=csv`} className="btn-ghost h-9 !px-3 text-xs"><FileText className="h-4 w-4 text-sky-400" />CSV</a>
            </div>
          </div>
        ))}
      </div>

      {/* Backup */}
      <div className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-200"><DatabaseBackup className="h-5 w-5 text-brand" />Database Backup</h2>
        <p className="mt-1 text-xs text-muted">A complete JSON snapshot of games, sellers, customers, accounts (no passwords), assignments, payments and settings. Restorable by re-import or by your admin.</p>
        <a href="/api/backup" className="btn-primary mt-4"><DatabaseBackup className="h-4 w-4" />Download Full Backup (JSON)</a>

        <div className="mt-5 grid gap-3 text-[11px] leading-relaxed text-zinc-400 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-panel2 p-3">
            <div className="mb-1 flex items-center gap-1 font-bold text-zinc-200"><Clock className="h-3.5 w-3.5 text-brand" />Recommended routine</div>
            Download this backup weekly (or before bulk imports/deletes). Keep copies in Google Drive / a second device.
          </div>
          <div className="rounded-xl border border-line bg-panel2 p-3">
            <div className="mb-1 flex items-center gap-1 font-bold text-zinc-200"><ShieldCheck className="h-3.5 w-3.5 text-green-400" />Platform backups</div>
            Supabase takes automatic backups on paid plans (Project Settings → Backups). The free plan has no managed backups — the JSON export above plus periodic <code className="rounded bg-panel3 px-1">supabase db dump</code> is your safety net.
          </div>
          <div className="rounded-xl border border-line bg-panel2 p-3">
            <div className="mb-1 flex items-center gap-1 font-bold text-yellow-400"><ShieldAlert className="h-3.5 w-3.5" />Credentials</div>
            No backup produced by this app contains passwords. To restore a complete database including encrypted credentials you must use a Supabase-level dump/backup and the same CREDENTIALS_KEY.
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link href="/settings" className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-zinc-200">View audit log in Settings <ChevronRight className="h-3 w-3" /></Link>
      </div>
    </div>
  );
}
