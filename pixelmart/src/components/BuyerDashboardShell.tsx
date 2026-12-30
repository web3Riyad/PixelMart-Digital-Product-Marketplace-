"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

const BUYER_NAV = [
  {
    label: "Overview",
    href: "/dashboard/buyer",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: "My Purchases",
    href: "/dashboard/buyer/purchases",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
  },
  {
    label: "My Reviews",
    href: "/dashboard/buyer/reviews",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    ),
  },
  {
    label: "Profile",
    href: "/dashboard/buyer/profile",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20a8 8 0 0 1 16 0" />
      </svg>
    ),
  },
] as const;

const SITE_LINKS = [
  { label: "Home", href: "/" },
  { label: "Explore Products", href: "/products" },
  { label: "My Cart", href: "/cart" },
  { label: "Become a Seller", href: "/become-seller" },
] as const;

const PAGE_TITLES: Record<string, string> = {
  "/dashboard/buyer": "Overview",
  "/dashboard/buyer/purchases": "My Purchases",
  "/dashboard/buyer/reviews": "My Reviews",
  "/dashboard/buyer/profile": "Profile Settings",
};

function PixelMartMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="7" y="7" width="7" height="7" rx="1.5" className="fill-primary-foreground" />
      <rect x="18" y="7" width="7" height="7" rx="1.5" fill="#D97706" />
      <rect x="7" y="18" width="7" height="7" rx="1.5" className="fill-primary-foreground opacity-80" />
      <rect x="18" y="18" width="7" height="7" rx="1.5" className="fill-primary-foreground" />
    </svg>
  );
}

export default function BuyerDashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const sessionUser = session?.user as
    | { name?: string; email?: string; role?: string; image?: string | null }
    | undefined;

  useEffect(() => {
    if (!isPending && !sessionUser) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/dashboard/buyer")}`);
    }
  }, [isPending, sessionUser, pathname, router]);

  useEffect(() => {
    const saved = window.localStorage.getItem("pixelmart-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldBeDark = saved ? saved === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", shouldBeDark);
    document.documentElement.classList.toggle("light", !shouldBeDark);
  }, []);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    document.documentElement.classList.toggle("light", !nextDark);
    window.localStorage.setItem("pixelmart-theme", nextDark ? "dark" : "light");
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  const pageTitle = PAGE_TITLES[pathname] || "Buyer Dashboard";
  const authReady = !isPending && Boolean(sessionUser);

  return (
    <div className="dashboard-canvas flex min-h-screen text-foreground">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Left Sidebar (ChatGPT / AI Model Style) */}
      <aside
        className={`sidebar-grain fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full"
        } ${
          sidebarCollapsed
            ? "lg:w-0 lg:overflow-hidden lg:border-r-0"
            : "lg:w-64"
        }`}
      >
        {/* Top Brand */}
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5"
          >
            <PixelMartMark />
            <div className="leading-tight">
              <p className="text-sm font-bold text-foreground">PixelMart</p>
              <p className="text-[11px] font-medium text-muted">Buyer Workspace</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-muted hover:bg-background hover:text-foreground lg:hidden"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Dashboard
          </p>
          <nav className="space-y-1">
            {BUYER_NAV.map((item) => {
              const active =
                item.href === "/dashboard/buyer"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground/80 hover:bg-background hover:text-foreground"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="my-5 h-px bg-border" />

          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Explore Site
          </p>
          <nav className="space-y-1">
            {SITE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-background hover:text-foreground"
              >
                <span>{link.label}</span>
                <svg className="h-3.5 w-3.5 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom User Profile & Actions */}
        <div className="border-t border-border p-3">
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-background p-2.5">
            {sessionUser?.image ? (
              <Image
                src={sessionUser.image}
                alt={sessionUser.name || "User"}
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {(sessionUser?.name || "B").charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {sessionUser?.name || "Buyer"}
              </p>
              <p className="truncate text-[11px] text-muted">
                {sessionUser?.email || "Checking session..."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:text-primary"
            >
              <svg className="hidden h-3.5 w-3.5 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg className="block h-3.5 w-3.5 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
              Theme
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:text-primary"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-lg border border-primary/35 bg-primary/10 p-2 text-primary transition-colors hover:bg-primary hover:text-primary-foreground lg:hidden"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Show sidebar" : "Hide sidebar"}
              className="hidden rounded-lg border border-primary/35 bg-primary/10 p-2 text-primary transition-colors hover:bg-primary hover:text-primary-foreground lg:flex"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18" />
              </svg>
            </button>
            <div>
              <h1 className="text-base font-bold text-foreground sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium capitalize text-primary sm:inline-block">
              {sessionUser?.role || "buyer"} account
            </span>
            <Link
              href="/products"
              className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Browse Store
            </Link>
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {!authReady && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/95 text-sm text-muted">
              Loading your workspace...
            </div>
          )}
          <div className={authReady ? undefined : "pointer-events-none opacity-0"}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
