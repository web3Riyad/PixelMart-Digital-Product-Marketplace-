"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

export type UserRole = "admin" | "seller" | "buyer";

export interface NavbarUser {
  name: string;
  email?: string;
  role: UserRole;
  image?: string;
}

interface NavbarProps {
  /** Pass the authenticated user from your session provider / Better Auth client. */
  user?: NavbarUser | null;
  /** Callback invoked when the user clicks Logout. */
  onLogout?: () => void | Promise<void>;
}

const PUBLIC_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Explore Products", href: "/products" },
  { label: "Become a Seller", href: "/become-seller" },
] as const;

const DASHBOARD_ROUTES: Record<UserRole, { href: string; label: string }> = {
  admin: { href: "/dashboard/admin", label: "Admin Dashboard" },
  seller: { href: "/dashboard/seller", label: "Seller Dashboard" },
  buyer: { href: "/dashboard/buyer", label: "Buyer Dashboard" },
};

function PixelMartLogo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="7" y="7" width="7" height="7" rx="1.5" className="fill-primary-foreground" />
      <rect x="18" y="7" width="7" height="7" rx="1.5" fill="#D97706" />
      <rect x="7" y="18" width="7" height="7" rx="1.5" className="fill-primary-foreground opacity-80" />
      <rect x="18" y="18" width="7" height="7" rx="1.5" className="fill-primary-foreground" />
    </svg>
  );
}

function ThemeToggleButton({ onToggle }: { onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Toggle color theme"
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-primary/40 hover:text-primary"
    >
      {/* Sun icon shown in dark mode */}
      <svg
        className="hidden h-4 w-4 dark:block"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
      {/* Moon icon shown in light mode */}
      <svg
        className="block h-4 w-4 dark:hidden"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </button>
  );
}

function UserAvatar({ user, size = 24 }: { user: NavbarUser; size?: number }) {
  if (user.image) {
    return (
      <Image
        src={user.image}
        alt={user.name}
        width={size}
        height={size}
        unoptimized
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
      style={{ width: size, height: size }}
    >
      {user.name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function Navbar({ user: userProp, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const sessionUser = session?.user as
    | { name?: string; email?: string; role?: string; image?: string | null }
    | undefined;

  const user: NavbarUser | null =
    userProp !== undefined
      ? userProp
      : sessionUser
        ? {
            name: sessionUser.name || "User",
            email: sessionUser.email,
            role:
              sessionUser.role === "admin" || sessionUser.role === "seller"
                ? sessionUser.role
                : "buyer",
            image: sessionUser.image || undefined,
          }
        : null;

  const cartKey = user?.email
    ? `pixelmart-cart:${user.email.toLowerCase()}`
    : null;

  useEffect(() => {
    const syncCart = () => {
      if (!cartKey) {
        setCartCount(0);
        return;
      }
      try {
        const raw = window.localStorage.getItem(cartKey);
        const parsed = raw ? JSON.parse(raw) : [];
        setCartCount(Array.isArray(parsed) ? parsed.length : 0);
      } catch {
        setCartCount(0);
      }
    };
    const id = window.setTimeout(syncCart, 0);
    window.addEventListener("pixelmart-cart-updated", syncCart);
    window.addEventListener("storage", syncCart);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pixelmart-cart-updated", syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, [cartKey]);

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

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const dashboardInfo = user ? DASHBOARD_ROUTES[user.role] : null;

  const handleLogoutClick = async () => {
    setMobileMenuOpen(false);
    if (onLogout) {
      await onLogout();
      return;
    }
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  if (pathname?.startsWith("/dashboard")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        {/* Brand: PixelMart logo and website name */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
        >
          <PixelMartLogo />
          <span className="text-xl font-bold tracking-tight text-foreground">
            Pixel<span className="text-primary">Mart</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex md:items-center md:gap-1">
          {PUBLIC_NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted hover:bg-surface hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {user && dashboardInfo && (
            <Link
              href={dashboardInfo.href}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive("/dashboard")
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              {dashboardInfo.label}
            </Link>
          )}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex md:items-center md:gap-2.5">
          {user && (
            <Link
              href="/cart"
              aria-label={`Shopping cart (${cartCount} items)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          <ThemeToggleButton onToggle={toggleTheme} />

          {user ? (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5">
                <UserAvatar user={user} size={24} />
                <span className="max-w-[120px] truncate text-sm font-medium text-foreground">
                  {user.name}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogoutClick}
                className="rounded-lg border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface hover:text-primary"
              >
                Logout
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                  isActive("/login")
                    ? "border-primary bg-surface text-primary"
                    : "border-border text-foreground hover:bg-surface hover:text-primary"
                }`}
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          {user && (
            <Link
              href="/cart"
              aria-label={`Shopping cart (${cartCount} items)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          <ThemeToggleButton onToggle={toggleTheme} />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground"
          >
            {mobileMenuOpen ? (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {PUBLIC_NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted hover:bg-surface hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            {user && dashboardInfo && (
              <Link
                href={dashboardInfo.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive("/dashboard")
                    ? "bg-primary text-primary-foreground"
                    : "text-muted hover:bg-surface hover:text-foreground"
                }`}
              >
                {dashboardInfo.label}
              </Link>
            )}
          </div>

          <div className="mt-4 border-t border-border pt-4">
            {user ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2">
                  <UserAvatar user={user} size={28} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                    <p className="text-xs capitalize text-muted">{user.role}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg border border-border bg-surface px-4 py-2.5 text-center text-sm font-medium text-foreground"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
