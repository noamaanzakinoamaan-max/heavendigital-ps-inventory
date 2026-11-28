"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Gamepad2, LayoutDashboard, Users, Truck, UserRound, ClipboardList,
  Wand2, Search, Download, Settings, LogOut, Menu, X,
} from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", icon: Gamepad2 },
  { href: "/sellers", label: "Sellers", icon: Truck },
  { href: "/customers", label: "Customers", icon: UserRound },
  { href: "/assignments", label: "Assignments", icon: ClipboardList },
  { href: "/import", label: "Smart Import", icon: Wand2 },
  { href: "/search", label: "Universal Search", icon: Search },
  { href: "/export", label: "Export & Backup", icon: Download },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const link = (item: (typeof NAV)[number]) => {
    const Icon = item.icon;
    const active = pathname === item.href || pathname.startsWith(item.href + "/");
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setOpen(false)}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
          active
            ? "bg-brand text-white shadow-glow"
            : "text-zinc-400 hover:bg-panel2 hover:text-zinc-100"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
        {item.label}
      </Link>
    );
  };

  const inner = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line p-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand">
            <Gamepad2 className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-black text-white">Heaven<span className="text-brand">Digital</span></div>
            <div className="text-[9px] font-semibold uppercase tracking-[0.25em] text-muted">PS Inventory</div>
          </div>
        </Link>
        <button className="rounded-lg p-2 text-zinc-400 hover:bg-panel2 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">{NAV.map(link)}</nav>

      <div className="border-t border-line p-3">
        <div className="mb-2 truncate px-3 text-[11px] text-muted" title={userEmail}>
          <span className="text-zinc-500">Signed in as</span>
          <br />{userEmail}
        </div>
        <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-red-950/40 hover:text-red-400">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Gamepad2 className="h-5 w-5 text-brand" />
          <span className="text-sm font-black text-white">Heaven<span className="text-brand">Digital</span></span>
        </Link>
        <button className="rounded-lg border border-line p-2 text-zinc-300" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-panel lg:block">
        {inner}
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-panel">{inner}</aside>
        </div>
      )}
    </>
  );
}
