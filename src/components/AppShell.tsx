"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { Avatar, PageSkeleton } from "./ui";
import { ConfirmDialog } from "./overlays";
import { GlobalSheets } from "./forms/GlobalSheets";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/properties", label: "Properties", icon: "building" },
  { href: "/units", label: "Units", icon: "door" },
  { href: "/tenants", label: "Tenants", icon: "users" },
  { href: "/contracts", label: "Contracts", icon: "contract" },
  { href: "/rents", label: "Rents", icon: "wallet" },
  { href: "/expenses", label: "Expenses", icon: "receipt" },
  { href: "/maintenance", label: "Maintenance", icon: "wrench" },
  { href: "/inventory", label: "Inventory", icon: "box" },
  { href: "/documents", label: "Documents", icon: "file" },
  { href: "/assistant", label: "AI assistant", icon: "sparkle" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

let firstLoadDone = false;

/** False during the first 300 ms after the app loads, so pages show skeletons. */
function useReady() {
  const [ready, setReady] = useState(firstLoadDone);
  useEffect(() => {
    if (firstLoadDone) return;
    const t = setTimeout(() => {
      firstLoadDone = true;
      setReady(true);
    }, 300);
    return () => clearTimeout(t);
  }, []);
  return ready;
}

function Logo() {
  return (
    <span className="flex items-center gap-2 text-[18px] font-bold text-white">
      <span className="inline-block h-[26px] w-[26px] rounded-[7px] bg-accent" aria-hidden="true" />
      RentDesk
    </span>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] md:py-2 transition-colors focus-visible:outline-accent ${
              active ? "bg-sidebar-active font-semibold text-white" : "text-sidebar-text hover:bg-sidebar-active/60 hover:text-white"
            }`}
          >
            <Icon name={item.icon} size={17} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserMenu({ ready, dark = false }: { ready: boolean; dark?: boolean }) {
  const name = useStore((s) => s.profile.name);
  const company = useStore((s) => s.profile.company);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shown = ready ? name : "Khalid";
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${shown}`}
        className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors ${dark ? "text-white hover:bg-white/10" : "hover:bg-white"}`}
      >
        <Avatar name={shown} color={dark ? "#3fb68b" : "#1f6f5c"} size={30} />
        <span className="hidden text-[14px] font-semibold sm:inline">{shown}</span>
        <Icon name="chevronDown" size={15} className={dark ? "text-white/70" : "text-muted"} />
      </button>
      {open && (
        <div role="menu" className="anim-pop absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 text-ink shadow-lg">
          <div className="border-b border-line px-4 py-3">
            <div className="font-semibold">{shown}</div>
            <div className="truncate text-xs text-muted">{ready ? company : ""}</div>
          </div>
          <Link role="menuitem" href="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-canvas">
            <Icon name="settings" size={16} className="text-muted" /> Settings
          </Link>
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              router.push("/login");
              toast("Signed out of the demo", "info");
            }}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-canvas"
          >
            <Icon name="logout" size={16} className="text-muted" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function DemoBanner() {
  const setResetOpen = useUI((s) => s.setResetOpen);
  return (
    <div className="flex items-center justify-center gap-2 bg-partial-bg px-4 py-1.5 text-center text-[12.5px] text-partial">
      <Icon name="info" size={14} />
      <span>Demo prototype, sample data only</span>
      <span aria-hidden="true">·</span>
      <button onClick={() => setResetOpen(true)} className="rounded font-semibold underline underline-offset-2 hover:no-underline">
        Reset demo
      </button>
    </div>
  );
}

export function ResetDemoDialog() {
  const open = useUI((s) => s.resetOpen);
  const setOpen = useUI((s) => s.setResetOpen);
  const resetDemo = useStore((s) => s.resetDemo);
  return (
    <ConfirmDialog
      open={open}
      onClose={() => setOpen(false)}
      onConfirm={() => {
        resetDemo();
        toast("Demo data restored to the original sample");
      }}
      title="Reset demo data?"
      body="Everything you added or changed will be replaced with the original sample data."
      confirmLabel="Reset demo"
    />
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const ready = useReady();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  // Scroll to top on navigation
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 md:hidden">
        <div className="relative z-10 flex items-center justify-between bg-sidebar px-4 py-2.5">
          <Link href="/dashboard" className="rounded">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <UserMenu ready={ready} dark />
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              className="rounded-lg p-2 text-white hover:bg-white/10"
            >
              <Icon name={menuOpen ? "x" : "menu"} size={22} />
            </button>
          </div>
        </div>
        {menuOpen && (
          <>
            <div className="anim-fade fixed inset-0 bg-black/30" onClick={() => setMenuOpen(false)} aria-hidden="true" />
            <div id="mobile-nav" className="anim-up absolute inset-x-0 top-full z-10 max-h-[calc(100dvh-84px)] overflow-y-auto bg-sidebar px-3 pb-4 pt-1 shadow-xl">
              <NavLinks onNavigate={() => setMenuOpen(false)} />
            </div>
          </>
        )}
      </div>

      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col overflow-y-auto bg-sidebar px-4 py-[22px] md:flex">
          <Link href="/dashboard" className="mb-7 rounded">
            <Logo />
          </Link>
          <NavLinks />
          <div className="mt-4 rounded-lg [@media(min-height:700px)]:mt-auto bg-sidebar-active/60 p-3 text-xs text-sidebar-text">
            <div className="font-semibold text-white">Demo workspace</div>
            Sample data for Muscat properties
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pb-10 pt-4 md:px-7 md:pt-5">
          <div className="mb-1 hidden justify-end md:flex">
            <UserMenu ready={ready} />
          </div>
          {ready ? children : <PageSkeleton />}
        </main>
      </div>

      {ready && <GlobalSheets />}
      <ResetDemoDialog />
    </div>
  );
}

/** Static stand-in shown while the shell streams in (no hooks, safe to prerender). */
export function ShellFallback() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="h-[29px] bg-partial-bg" />
      <div className="h-[54px] bg-sidebar md:hidden" />
      <div className="flex flex-1">
        <aside className="hidden w-[220px] shrink-0 bg-sidebar px-4 py-[22px] md:block">
          <Logo />
        </aside>
        <main className="min-w-0 flex-1 px-4 pb-10 pt-4 md:px-7 md:pt-[62px]">
          <PageSkeleton />
        </main>
      </div>
    </div>
  );
}
