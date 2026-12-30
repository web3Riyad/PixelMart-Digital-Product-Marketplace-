"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface SellerApplication {
  _id: string;
  storeName: string;
  storeDescription: string;
  primaryCategory?: string;
  portfolioUrl?: string;
  phone?: string;
  experience?: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string | null;
  createdAt: string;
}

interface Category {
  _id: string;
  name: string;
}

interface ToastState {
  type: "success" | "error";
  message: string;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function BecomeSellerPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const sessionUser = session?.user as
    | { id?: string; name?: string; email?: string; role?: string }
    | undefined;

  const email = sessionUser?.email?.toLowerCase() || "";
  const role = sessionUser?.role || "buyer";

  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingApp, setLoadingApp] = useState(true);
  const [reapplying, setReapplying] = useState(false);

  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [primaryCategory, setPrimaryCategory] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [experience, setExperience] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    if (!isPending && !sessionUser) {
      router.replace("/login?redirect=/become-seller");
    }
  }, [isPending, sessionUser, router]);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await fetch(`${API_URL}/api/categories`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
          if (data.categories.length > 0) {
            setPrimaryCategory((prev) => prev || data.categories[0].name);
          }
        }
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function loadApplication() {
      try {
        const res = await fetch(
          `${API_URL}/api/seller-applications/me?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        const app: SellerApplication | null = data.application || null;
        setApplication(app);
        if (app && app.status === "rejected") {
          setStoreName(app.storeName || "");
          setStoreDescription(app.storeDescription || "");
          setPrimaryCategory(app.primaryCategory || "");
          setPortfolioUrl(app.portfolioUrl || "");
          setPhone(app.phone || "");
          setExperience(app.experience || "");
        }
      } catch (err) {
        console.error("Failed to load seller application:", err);
      } finally {
        if (active) setLoadingApp(false);
      }
    }

    loadApplication();
    return () => {
      active = false;
    };
  }, [email]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !storeDescription.trim()) {
      showToast("error", "Please enter both a Store Name and Store Description.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/seller-applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: sessionUser?.id,
          userName: sessionUser?.name,
          email,
          storeName: storeName.trim(),
          storeDescription: storeDescription.trim(),
          primaryCategory,
          portfolioUrl: portfolioUrl.trim(),
          phone: phone.trim(),
          experience: experience.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Could not submit your application.");
        return;
      }
      setApplication(data.application);
      setReapplying(false);
      showToast("success", "Seller application submitted for Admin review!");
    } catch (err) {
      console.error("Seller application error:", err);
      showToast("error", "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isPending || !sessionUser || loadingApp) {
    return (
      <section className="filter-product-section flex min-h-[70vh] items-center justify-center">
        <p className="text-sm text-muted">Loading seller application...</p>
      </section>
    );
  }

  return (
    <section className="filter-product-section relative min-h-[75vh] py-12 sm:py-16">
      {/* Floating Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            aria-live="polite"
            className={`fixed top-20 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg sm:right-6 ${
              toast.type === "success"
                ? "bg-emerald-600 text-white"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="mb-8 text-center"
        >
          <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
            Creator Program
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Become a Seller on PixelMart
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-muted sm:text-base">
            Publish your digital products, reach thousands of buyers, and keep
            90% net earnings on every verified sale.
          </p>
        </motion.div>

        {/* Admin Account Notice */}
        {role === "admin" && (
          <div className="rounded-2xl border border-border bg-background p-8 text-center shadow-sm dark:bg-surface">
            <h2 className="text-xl font-bold text-foreground">
              You are signed in as an Admin
            </h2>
            <p className="mt-2 text-sm text-muted">
              Manage incoming seller applications from the Admin Dashboard.
            </p>
            <Link
              href="/dashboard/admin"
              className="mt-5 inline-block rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Go to Admin Dashboard
            </Link>
          </div>
        )}

        {/* Approved Seller View */}
        {role !== "admin" && (role === "seller" || application?.status === "approved") && (
          <div className="rounded-2xl border border-emerald-500/30 bg-background p-8 text-center shadow-sm dark:bg-surface">
            <span className="inline-block rounded-full bg-emerald-600/15 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Application Status: Approved
            </span>
            <h2 className="mt-4 text-2xl font-bold text-foreground">
              Welcome to the Creator Community!
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
              {application?.storeName
                ? `Your store "${application.storeName}" is approved. You can now publish digital products and track sales & earnings.`
                : "Your account has Seller access. Start listing your digital products from your Seller Dashboard."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/dashboard/seller"
                className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Open Seller Dashboard
              </Link>
              <Link
                href="/products"
                className="rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-foreground hover:border-primary/40 dark:bg-background"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        )}

        {/* Pending Application View */}
        {role === "buyer" && application?.status === "pending" && (
          <div className="rounded-2xl border border-border bg-background p-8 shadow-sm dark:bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
              <div>
                <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Application Status: Pending Review
                </span>
                <h2 className="mt-3 text-2xl font-bold text-foreground">
                  {application.storeName}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Submitted on {formatDate(application.createdAt)}
                </p>
              </div>
              <Link
                href="/dashboard/buyer"
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/40 dark:bg-background"
              >
                Back to Buyer Dashboard
              </Link>
            </div>

            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface p-4 sm:col-span-2 dark:bg-background">
                <p className="text-xs font-semibold text-muted">Store Description</p>
                <p className="mt-1 text-foreground">{application.storeDescription}</p>
              </div>
              {application.primaryCategory && (
                <div className="rounded-xl border border-border bg-surface p-4 dark:bg-background">
                  <p className="text-xs font-semibold text-muted">Primary Category</p>
                  <p className="mt-1 font-medium text-foreground">
                    {application.primaryCategory}
                  </p>
                </div>
              )}
              {application.portfolioUrl && (
                <div className="rounded-xl border border-border bg-surface p-4 dark:bg-background">
                  <p className="text-xs font-semibold text-muted">Portfolio / Website</p>
                  <a
                    href={application.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block truncate font-medium text-primary hover:underline"
                  >
                    {application.portfolioUrl}
                  </a>
                </div>
              )}
            </div>

            <p className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted dark:bg-background">
              Our Admin team is reviewing your application. You will not be able
              to access Seller Dashboard features until it is approved.
            </p>
          </div>
        )}

        {/* Rejected Application Status Card */}
        {role === "buyer" && application?.status === "rejected" && !reapplying && (
          <div className="rounded-2xl border border-red-500/30 bg-background p-8 shadow-sm dark:bg-surface">
            <span className="inline-block rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-700 dark:text-rose-400">
              Application Status: Rejected
            </span>
            <h2 className="mt-3 text-2xl font-bold text-foreground">
              {application.storeName}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Submitted on {formatDate(application.createdAt)}
            </p>
            <div className="mt-4 rounded-xl border border-red-500/20 bg-surface p-4 dark:bg-background">
              <p className="text-xs font-semibold text-muted">Admin Feedback</p>
              <p className="mt-1 text-sm text-foreground">
                {application.rejectionReason ||
                  "Please provide more details about your store and portfolio before re-applying."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReapplying(true)}
              className="mt-6 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Update &amp; Re-apply
            </button>
          </div>
        )}

        {/* Application Form (no application yet OR re-applying after rejection) */}
        {role === "buyer" && (!application || reapplying) && (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-border bg-background p-6 shadow-md sm:p-8 dark:bg-surface"
          >
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold text-foreground">
                {reapplying ? "Re-submit Seller Application" : "Seller Application Form"}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Applying as <strong className="text-foreground">{sessionUser.name}</strong> ({email})
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="store-name"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Store Name *
                </label>
                <input
                  id="store-name"
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="e.g., PixelForge Studio"
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                />
              </div>

              <div>
                <label
                  htmlFor="primary-category"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Primary Category
                </label>
                <select
                  id="primary-category"
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="store-description"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Store Description *
              </label>
              <textarea
                id="store-description"
                rows={4}
                required
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
                placeholder="Describe the digital products you plan to sell, your target audience, and quality standards..."
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="portfolio-url"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Portfolio / Website URL
                </label>
                <input
                  id="portfolio-url"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://yourportfolio.com"
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-phone"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Contact Phone
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1XXX-XXXXXX"
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="creator-experience"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Experience / Previous Work (Optional)
              </label>
              <textarea
                id="creator-experience"
                rows={2}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="Share years of experience, tools you use (Figma, Next.js, etc.), or previous marketplaces."
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <p className="text-xs text-muted">
                Applications start as <strong>Pending</strong> until reviewed by an Admin.
              </p>
              <div className="flex gap-2.5">
                {reapplying && (
                  <button
                    type="button"
                    onClick={() => setReapplying(false)}
                    className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground dark:bg-background"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
