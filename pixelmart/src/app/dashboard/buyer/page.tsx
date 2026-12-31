"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface OverviewStats {
  totalPurchases: number;
  totalAmountSpent: number;
  downloadableProducts: number;
  totalReviews: number;
}

interface RecentPurchase {
  _id: string;
  orderNumber: string;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  items: Array<{ productId: string; productName: string }>;
}

interface RecentDownload {
  productId: string;
  productName: string;
  category: string;
  sellerName: string;
  purchasedAt: string;
  orderNumber: string;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function BuyerOverviewPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email;

  const [stats, setStats] = useState<OverviewStats>({
    totalPurchases: 0,
    totalAmountSpent: 0,
    downloadableProducts: 0,
    totalReviews: 0,
  });
  const [recentPurchases, setRecentPurchases] = useState<RecentPurchase[]>([]);
  const [recentDownloads, setRecentDownloads] = useState<RecentDownload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function load() {
      try {
        const res = await authFetch(
          `${API_URL}/api/buyer/overview?email=${encodeURIComponent(email || "")}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setStats(data.stats || stats);
        setRecentPurchases(Array.isArray(data.recentPurchases) ? data.recentPurchases : []);
        setRecentDownloads(Array.isArray(data.recentDownloads) ? data.recentDownloads : []);
        setError(null);
      } catch (err) {
        console.error("Failed to load buyer overview:", err);
        if (active) setError("Could not load dashboard stats. Ensure the API server is running.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);

  const statCards = [
    { label: "Total Purchases", value: stats.totalPurchases },
    { label: "Total Amount Spent", value: `$${stats.totalAmountSpent.toFixed(2)}` },
    { label: "Downloadable Products", value: stats.downloadableProducts },
    { label: "Total Reviews", value: stats.totalReviews },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Welcome back, {session?.user?.name || "Buyer"}
        </h2>
        <p className="text-sm text-muted">
          Here is a live summary of your purchases, downloads, and reviews.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-surface px-4 py-3 text-sm text-foreground">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.05 }}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <p className="text-xs font-medium text-muted">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {loading ? "—" : card.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Recent Purchases & Recently Accessed Downloads */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-foreground">Recent Purchases</h3>
            <Link
              href="/dashboard/buyer/purchases"
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-muted">Loading purchases...</p>
          ) : recentPurchases.length === 0 ? (
            <p className="text-sm text-muted">No purchases yet.</p>
          ) : (
            <div className="space-y-3">
              {recentPurchases.map((order) => (
                <div
                  key={order._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {order.items?.[0]?.productName || order.orderNumber}
                    </p>
                    <p className="text-xs text-muted">
                      {order.orderNumber} • {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-foreground">
                      ${Number(order.totalAmount).toFixed(2)}
                    </p>
                    <span className="inline-block rounded bg-surface px-2 py-0.5 text-[10px] font-semibold capitalize text-primary">
                      {order.paymentStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-foreground">
              Recently Accessed Downloads
            </h3>
            <Link
              href="/products"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Browse more
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-muted">Loading downloads...</p>
          ) : recentDownloads.length === 0 ? (
            <p className="text-sm text-muted">No downloadable products yet.</p>
          ) : (
            <div className="space-y-3">
              {recentDownloads.map((item) => (
                <div
                  key={`${item.orderNumber}-${item.productId}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted">
                      {item.category} • by {item.sellerName}
                    </p>
                  </div>
                  <Link
                    href={`/products/${item.productId}`}
                    className="shrink-0 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40"
                  >
                    Open Asset
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
