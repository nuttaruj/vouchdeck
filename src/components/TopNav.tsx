"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileCheck2, LayoutDashboard, Receipt, Sparkles } from "lucide-react";

interface TopNavProps {
  portalHref?: string;
}

export function TopNav({ portalHref = "/portal/qt-2026-001" }: TopNavProps) {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "1. Builder", icon: Receipt, active: pathname === "/" },
    {
      href: portalHref,
      label: "2. Client Portal",
      icon: FileCheck2,
      active: pathname.startsWith("/portal"),
    },
    {
      href: "/dashboard",
      label: "3. Dashboard",
      icon: LayoutDashboard,
      active: pathname.startsWith("/dashboard"),
    },
  ];

  return (
    <nav className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#07090F]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-bold tracking-tight text-white">
            VouchDeck
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  item.active
                    ? "bg-white/15 text-white border border-white/15"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300 md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>Vercel Hobby · No-Login Demo</span>
        </div>
      </div>
    </nav>
  );
}
