"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

const SELLER_NAV = [
  { label: "Overview", href: "/dashboard/seller" },
  { label: "Add Product", href: "/dashboard/seller/products/add" },
  { label: "My Products", href: "/dashboard/seller/products" },
  { label: "Sales", href: "/dashboard/seller/sales" },
  { label: "Earnings", href: "/dashboard/seller/earnings" },
  { label: "Reviews", href: "/dashboard/seller/reviews" },
  { label: "Profile", href: "/dashboard/seller/profile" },
] as const;

const SITE_LINKS = [
  { label: "Home", href: "/" },
  { label: "Explore Products", href: "/products" },
] as const;

const PAGE_TITLES: Record<string, string> = {
  "/dashboard/seller": "Seller Overview",
  "/dashboard/seller/products/add": "Add Product",
  "/dashboard/seller/products": "My Products",
  "/dashboard/seller/sales": "Sales",
  "/dashboard/seller/earnings": "Earnings",
  "/dashboard/seller/reviews": "Product Reviews",
  "/dashboard/seller/profile": "Seller Profile",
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

export default function SellerDashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const sessionUser = session?.user as
    | { name?: string; email?: string; role?: string; image?: string | null }
    | undefined;

  const isAuthorizedSeller =
    sessionUser?.role === "seller" || sessionUser?.role === "admin";

  useEffect(() => {
    if (!isPending && !sessionUser) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/dashboard/seller")}`);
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

  const pageTitle = PAGE_TITLES[pathname] || "Seller Dashboard";
  const authReady = !isPending && Boolean(sessionUser);

  return (
    <div className="dashboard-canvas flex min-h-screen text-foreground">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Left Sidebar (AI Workspace Style + Grain Texture) */}
      <aside
        className={`sidebar-grain fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full"
        } ${
          sidebarCollapsed ? "lg:w-0 lg:overflow-hidden lg:border-r-0" : "lg:w-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link href="/" onClick={() => setSidebarOpen(false)} className="flex items-center gap-2.5">
            <PixelMartMark />
            <div className="leading-tight">
              <p className="text-sm font-bold text-foreground">PixelMart</p>
              <p className="text-[11px] font-medium text-muted">Seller Studio</p>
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

        <div className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Seller Tools
          </p>
          <nav className="space-y-1">
            {SELLER_NAV.map((item) => {
              const active =
                item.href === "/dashboard/seller" || item.href === "/dashboard/seller/products"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground/80 hover:bg-background hover:text-foreground"
                  }`}
                >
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

        <div className="border-t border-border p-3">
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-background p-2.5">
            {sessionUser?.image ? (
              <Image
                src={sessionUser.image}
                alt={sessionUser.name || "Seller"}
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {(sessionUser?.name || "S").charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {sessionUser?.name || "Seller"}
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
              className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground hover:text-primary"
            >
              Theme
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground hover:text-primary"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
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
              className="hidden rounded-lg border border-primary/35 bg-primary/10 p-2 text-primary transition-colors hover:bg-primary hover:text-primary-foreground lg:flex"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18" />
              </svg>
            </button>
            <h1 className="text-base font-bold text-foreground sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <Link
            href="/dashboard/seller/products/add"
            className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            + Add Product
          </Link>
        </header>

        <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {!authReady && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/95 text-sm text-muted">
              Loading seller studio...
            </div>
          )}

          {authReady && !isAuthorizedSeller ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-8 text-center">
              <h2 className="text-xl font-bold text-foreground">
                Seller Access Required
              </h2>
              <p className="mt-2 text-sm text-muted">
                Only approved Sellers can access Seller Studio. Apply for a
                seller account and wait for Admin approval.
              </p>
              <Link
                href="/become-seller"
                className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Check Seller Application
              </Link>
            </div>
          ) : (
            <div className={authReady ? undefined : "pointer-events-none opacity-0"}>
              {children}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
