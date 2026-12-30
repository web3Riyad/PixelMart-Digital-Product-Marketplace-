"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { authClient } from "@/lib/auth-client";

interface ToastState {
  type: "success" | "error";
  message: string;
}

interface FieldErrors {
  email?: string;
  password?: string;
}

function getDashboardRoute(role?: string): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/buyer";
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (!password) {
      next.password = "Please enter your password.";
    }
    return next;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      showToast("error", "Please enter both a valid email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        showToast(
          "error",
          error.message || "Invalid email or password. Please try again."
        );
        return;
      }

      const sessionRes = await authClient.getSession();
      const userRole = (sessionRes?.data?.user as { role?: string } | undefined)?.role;

      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get("redirect");
      const safeRedirect =
        redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : getDashboardRoute(userRole);

      showToast("success", "Welcome back! Redirecting...");
      window.setTimeout(() => {
        router.push(safeRedirect);
        router.refresh();
      }, 900);
    } catch (err) {
      console.error("Login error:", err);
      showToast("error", "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="filter-product-section relative py-12 sm:py-16">
      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            aria-live="polite"
            className={`fixed top-20 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg sm:right-6 ${
              toast.type === "success"
                ? "border-emerald-500/30 bg-emerald-600 text-white"
                : "border-red-500/30 bg-[#330808] text-white dark:bg-[#B06F4B] dark:text-white"
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="grid overflow-hidden rounded-3xl border border-border bg-background shadow-xl lg:grid-cols-12 dark:bg-surface"
        >
          {/* Left Showcase Panel */}
          <div className="hidden flex-col justify-between bg-[#330808] p-8 text-white lg:col-span-5 lg:flex dark:bg-[#150C0E]">
            <div>
              <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
                Welcome Back
              </span>
              <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white">
                Access Your PixelMart Dashboard
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#FFE4E6]">
                Sign in to manage your digital downloads, track sales and
                earnings, or administer marketplace listings based on your role.
              </p>

              <div className="mt-6 space-y-2 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-[#FFE4E6]">
                <p className="font-semibold text-white">Role-Based Access</p>
                <p>• Buyers → Purchases, downloads &amp; reviews</p>
                <p>• Sellers → Products, sales &amp; earnings</p>
                <p>• Admins → Users, approvals &amp; orders</p>
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/15">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/images/hero-templates.jpg"
                  alt="PixelMart storefront preview"
                  fill
                  sizes="40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Don&apos;t have an account yet?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-primary hover:underline"
                >
                  Create one here
                </Link>
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Email */}
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                    errors.email ? "border-red-500" : "border-border"
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-rose-400">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full rounded-xl border bg-background px-4 py-3 pr-11 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                      errors.password ? "border-red-500" : "border-border"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" x2="23" y1="1" y2="23" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-rose-400">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs font-medium uppercase tracking-wider text-muted">
                or
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <GoogleAuthButton
              callbackURL="/"
              label="Sign in with Google"
              onError={(msg) => showToast("error", msg)}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
