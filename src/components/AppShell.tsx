"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Calculator,
  LineChart,
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
} from "lucide-react";
import {
  getCurrentUser,
  getStorageMode,
  signOutUser,
  type AuthSessionUser,
} from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "Kalkulator", shortLabel: "Kalkulator", Icon: Calculator },
  { href: "/journal", label: "Jurnal", shortLabel: "Jurnal", Icon: BookOpen },
  {
    href: "/analytics",
    label: "Analitik",
    shortLabel: "Analitik",
    Icon: LineChart,
  },
  {
    href: "/settings",
    label: "Profil Risiko",
    shortLabel: "Profil",
    Icon: SlidersHorizontal,
  },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const storageMode = getStorageMode();

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleSignOut() {
    await signOutUser();
    setUser(null);
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-[#0F1216] text-[#F0F4F8] lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-[#E5A93C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0F1216]"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop Left Navigation Rail (>= 1024px) */}
      <aside
        aria-label="Navigasi utama"
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-[#2A3340] lg:bg-[#171C23] transition-[width] duration-150 ${
          collapsed ? "lg:w-[68px]" : "lg:w-[224px]"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#2A3340] px-3">
          {!collapsed && (
            <Link
              href="/"
              className="flex items-center gap-2 rounded-[6px] px-2 py-1 text-base font-semibold tracking-tight text-[#F0F4F8]"
            >
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#E5A93C]"
              />
              <span>RiskLog</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas navigasi" : "Ciutkan navigasi"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[#9AA7B8] hover:bg-[#1F2630] hover:text-[#F0F4F8]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2" aria-label="Menu aplikasi">
          {!collapsed && (
            <p className="px-3 pb-1 pt-2 text-xs font-medium text-[#8796AA]">
              Ruang Kerja
            </p>
          )}
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                aria-label={collapsed ? label : undefined}
                title={collapsed ? label : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 text-sm transition-colors duration-100 ${
                  collapsed ? "justify-center px-0" : ""
                } ${
                  isActive
                    ? "border-l-[3px] border-[#E5A93C] bg-[#1F2630] font-semibold text-[#F0F4F8]"
                    : "border-l-[3px] border-transparent text-[#9AA7B8] hover:bg-[#1F2630]/60 hover:text-[#F0F4F8]"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? "text-[#E5A93C]" : ""
                  }`}
                  aria-hidden="true"
                />
                {!collapsed && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#2A3340] p-2">
          {user ? (
            <div className="space-y-1">
              {!collapsed && (
                <p className="truncate px-3 pt-1 text-xs text-[#9AA7B8]">
                  {user.email}
                </p>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={collapsed ? "Keluar akun" : undefined}
                title={collapsed ? "Keluar" : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-[6px] px-3 text-sm text-[#9AA7B8] hover:bg-[#1F2630] hover:text-[#F0F4F8] ${
                  collapsed ? "justify-center px-0" : ""
                }`}
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                {!collapsed && <span>Keluar</span>}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              aria-label={collapsed ? "Masuk akun" : undefined}
              title={collapsed ? "Masuk" : undefined}
              className={`flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 text-sm text-[#9AA7B8] hover:bg-[#1F2630] hover:text-[#F0F4F8] ${
                collapsed ? "justify-center px-0" : ""
              }`}
            >
              <LogIn className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!collapsed && (
                <span>
                  {storageMode === "supabase" ? "Masuk Akun" : "Akun & Sync"}
                </span>
              )}
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile & Tablet Column Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar for Mobile (< 640px) and Tablet (640px - 1023px) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#2A3340] bg-[#171C23] px-4 lg:hidden">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-[#F0F4F8]"
          >
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#E5A93C]"
            />
            <span>RiskLog</span>
          </Link>

          {/* Tablet Horizontal Nav (640px - 1023px) */}
          <nav
            aria-label="Navigasi tablet"
            className="hidden items-center gap-1 sm:flex"
          >
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const isActive =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-[44px] items-center gap-2 rounded-[6px] px-3 text-sm transition-colors duration-100 ${
                    isActive
                      ? "bg-[#1F2630] font-semibold text-[#F0F4F8] underline decoration-[#E5A93C] decoration-2 underline-offset-8"
                      : "text-[#9AA7B8] hover:bg-[#1F2630]/60 hover:text-[#F0F4F8]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isActive ? "text-[#E5A93C]" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-2.5 text-sm text-[#9AA7B8] hover:bg-[#1F2630] hover:text-[#F0F4F8]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-2.5 text-sm text-[#9AA7B8] hover:bg-[#1F2630] hover:text-[#F0F4F8]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Masuk</span>
            </Link>
          )}
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-4 pb-24 sm:px-6 sm:py-6 sm:pb-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< 640px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#2A3340] bg-[#171C23] pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {NAV_ITEMS.map(({ href, shortLabel, Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 border-t-2 text-xs transition-colors duration-100 ${
                isActive
                  ? "border-[#E5A93C] bg-[#1F2630]/70 font-semibold text-[#F0F4F8]"
                  : "border-transparent text-[#9AA7B8] active:bg-[#1F2630]"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] ${
                  isActive ? "text-[#E5A93C]" : ""
                }`}
                aria-hidden="true"
              />
              <span>{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
