"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface EarningsSummary {
  totalGrossSales: number;
  platformCommission: number;
  netEarnings: number;
  commissionRate: number;
}

interface EarningRow {
  orderId: string;
  orderNumber: string;
  productName: string;
  purchaseDate: string;
  grossSale: number;
  commission: number;
  netEarnings: number;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function SellerEarningsPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email?.toLowerCase() || "";

  const [summary, setSummary] = useState<EarningsSummary>({
    totalGrossSales: 0,
    platformCommission: 0,
    netEarnings: 0,
    commissionRate: 10,
  });
  const [history, setHistory] = useState<EarningRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!email) return;
    let active = true;
    async function load() {
      try {
        const res = await authFetch(
          `${API_URL}/api/seller/earnings?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        if (data.summary) setSummary(data.summary);
        setHistory(Array.isArray(data.history) ? data.history : []);
      } catch (err) {
        console.error("Failed to fetch seller earnings:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [email]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Earnings Report
        </h2>
        <p className="mt-1 text-sm text-muted">
          Platform commission is 10% per verified sale. You keep 90% net earnings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-xs font-medium text-muted">Total Gross Sales</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {loading ? "—" : `$${summary.totalGrossSales.toFixed(2)}`}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-xs font-medium text-muted">
            Platform Commission ({summary.commissionRate}%)
          </p>
          <p className="mt-2 text-3xl font-bold text-muted">
            {loading ? "—" : `-$${summary.platformCommission.toFixed(2)}`}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-xs font-medium text-muted">Estimated Net Earnings (90%)</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {loading ? "—" : `$${summary.netEarnings.toFixed(2)}`}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="mb-4 text-base font-bold text-foreground">
          Verified Earnings History
        </h3>
        {loading ? (
          <p className="text-sm text-muted">Loading history...</p>
        ) : history.length === 0 ? (
          <p className="text-sm text-muted">No verified earnings yet.</p>
        ) : (
          <div className="space-y-2.5">
            {history.map((row, idx) => (
              <div
                key={`${row.orderId}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {row.productName}
                  </p>
                  <p className="text-xs text-muted">
                    {row.orderNumber} • {formatDate(row.purchaseDate)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-muted">
                    Gross ${row.grossSale.toFixed(2)} • Fee -${row.commission.toFixed(2)}
                  </p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    +${row.netEarnings.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
