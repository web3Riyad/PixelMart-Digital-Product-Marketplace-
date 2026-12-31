"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";
import type { Product } from "@/types/product";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface SellerStats {
  totalProducts: number;
  approvedProducts: number;
  pendingProducts: number;
  rejectedProducts: number;
  totalSales: number;
  paidOrdersCount: number;
  grossSales: number;
  estimatedEarnings: number;
  averageRating: number;
}

interface MonthlyStat {
  label: string;
  sales: number;
  earnings: number;
  orders: number;
}

export default function SellerOverviewPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email?.toLowerCase() || "";

  const [stats, setStats] = useState<SellerStats | null>(null);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStat[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function load() {
      try {
        const res = await authFetch(
          `${API_URL}/api/seller/overview?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setStats(data.stats || null);
        setMonthlyStats(Array.isArray(data.monthlyStats) ? data.monthlyStats : []);
        setBestSellers(Array.isArray(data.bestSellingProducts) ? data.bestSellingProducts : []);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch seller overview:", err);
        if (active) setError("Could not load seller statistics.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [email]);

  const maxSales = Math.max(...monthlyStats.map((m) => m.sales), 1);

  const cards = [
    { label: "Total Products", value: stats?.totalProducts ?? "—" },
    { label: "Approved Products", value: stats?.approvedProducts ?? "—" },
    { label: "Pending Approval", value: stats?.pendingProducts ?? "—" },
    { label: "Rejected Products", value: stats?.rejectedProducts ?? "—" },
    { label: "Total Sales", value: stats?.totalSales ?? "—" },
    {
      label: "Estimated Net Earnings (90%)",
      value: stats ? `$${stats.estimatedEarnings.toFixed(2)}` : "—",
    },
    {
      label: "Average Rating",
      value: stats ? `★ ${stats.averageRating.toFixed(1)}` : "—",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Welcome, {session?.user?.name || "Seller"}
        </h2>
        <p className="text-sm text-muted">
          Live snapshot of your digital products, paid sales, and estimated net earnings.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-surface px-4 py-3 text-sm text-foreground">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <p className="text-xs font-medium text-muted">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {loading ? "—" : card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Real Monthly Sales & Earnings Chart + Best Sellers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Monthly Sales &amp; Net Earnings
              </h3>
              <p className="text-xs text-muted">
                Aggregated from verified paid orders in MongoDB
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Gross
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" /> Net (90%)
              </span>
            </div>
          </div>

          {monthlyStats.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted">
              No paid order data available yet.
            </div>
          ) : (
            <div className="flex h-52 items-end justify-around gap-4 rounded-xl border border-border bg-background px-4 pt-6 pb-3">
              {monthlyStats.map((m) => (
                <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex w-full max-w-[60px] flex-1 items-end justify-center gap-1.5">
                    <div
                      title={`Gross: $${m.sales.toFixed(2)}`}
                      style={{ height: `${Math.max((m.sales / maxSales) * 100, 8)}%` }}
                      className="w-1/2 rounded-t-md bg-primary transition-all"
                    />
                    <div
                      title={`Net: $${m.earnings.toFixed(2)}`}
                      style={{ height: `${Math.max((m.earnings / maxSales) * 100, 8)}%` }}
                      className="w-1/2 rounded-t-md bg-[#D97706] transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-muted">{m.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-foreground">
              Best-Selling Products
            </h3>
            <Link
              href="/dashboard/seller/products"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Manage all
            </Link>
          </div>

          {bestSellers.length === 0 ? (
            <p className="text-sm text-muted">No approved products yet.</p>
          ) : (
            <div className="space-y-3">
              {bestSellers.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {p.name}
                    </p>
                    <p className="text-xs text-muted">
                      {p.category} • ★ {Number(p.rating || 0).toFixed(1)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-surface px-2.5 py-1 text-xs font-semibold text-primary">
                    {p.totalSales} sales
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
