"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  totalProducts: number;
  pendingApprovals: number;
  pendingProducts: number;
  pendingSellerApps: number;
  totalOrders: number;
  verifiedGrossRevenue: number;
}

interface MonthlyRevenue {
  label: string;
  revenue: number;
  orders: number;
}

interface CategoryDist {
  category: string;
  count: number;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([]);
  const [categories, setCategories] = useState<CategoryDist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/overview`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setStats(data.stats || null);
        setMonthlyRevenue(Array.isArray(data.monthlyRevenue) ? data.monthlyRevenue : []);
        setCategories(Array.isArray(data.categoryDistribution) ? data.categoryDistribution : []);
      } catch (err) {
        console.error("Failed to fetch admin overview:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const maxRevenue = Math.max(...monthlyRevenue.map((m) => m.revenue), 1);
  const maxCategory = Math.max(...categories.map((c) => c.count), 1);

  const kpis = [
    { label: "Total Users", value: stats?.totalUsers ?? "—" },
    { label: "Total Sellers", value: stats?.totalSellers ?? "—" },
    { label: "Total Buyers", value: stats?.totalBuyers ?? "—" },
    { label: "Total Products", value: stats?.totalProducts ?? "—" },
    { label: "Pending Approvals", value: stats?.pendingApprovals ?? "—" },
    { label: "Total Orders", value: stats?.totalOrders ?? "—" },
    {
      label: "Verified Gross Revenue",
      value: stats ? `$${stats.verifiedGrossRevenue.toFixed(2)}` : "—",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Platform Overview
        </h2>
        <p className="text-sm text-muted">
          Live metrics computed directly from PixelMart&apos;s MongoDB records.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((card) => (
          <div key={card.label} className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-medium text-muted">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {loading ? "—" : card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Chart */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-base font-bold text-foreground">
            Monthly Sales &amp; Revenue
          </h3>
          <p className="mb-5 text-xs text-muted">From verified paid orders</p>

          {monthlyRevenue.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted">
              No paid order data yet.
            </div>
          ) : (
            <div className="flex h-52 items-end justify-around gap-4 rounded-xl border border-border bg-background px-4 pt-6 pb-3">
              {monthlyRevenue.map((m) => (
                <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-semibold text-foreground">
                    ${m.revenue.toFixed(0)}
                  </span>
                  <div
                    style={{ height: `${Math.max((m.revenue / maxRevenue) * 100, 10)}%` }}
                    className="w-full max-w-[44px] rounded-t-md bg-primary"
                  />
                  <span className="text-[11px] font-medium text-muted">{m.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category Distribution Chart */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-base font-bold text-foreground">
            Product Category Distribution
          </h3>
          <p className="mb-5 text-xs text-muted">All submitted products by category</p>

          <div className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-foreground">{cat.category}</span>
                  <span className="text-muted">{cat.count}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-background">
                  <div
                    style={{ width: `${Math.max((cat.count / maxCategory) * 100, 6)}%` }}
                    className="h-full rounded-full bg-primary"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
