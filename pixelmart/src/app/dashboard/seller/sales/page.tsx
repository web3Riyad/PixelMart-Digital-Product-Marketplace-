"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface SaleItem {
  orderId: string;
  orderNumber: string;
  purchaseDate: string;
  productName: string;
  quantity: number;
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

export default function SellerSalesPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email?.toLowerCase() || "";

  const [sales, setSales] = useState<SaleItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!email) return;
    let active = true;
    async function load() {
      try {
        const res = await authFetch(
          `${API_URL}/api/seller/sales?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setSales(Array.isArray(data.sales) ? data.sales : []);
      } catch (err) {
        console.error("Failed to fetch seller sales:", err);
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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Sales</h2>
        <p className="mt-1 text-sm text-muted">
          Order items from verified paid orders containing your digital products.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
                <th className="px-5 py-3.5 font-semibold">Qty</th>
                <th className="px-5 py-3.5 font-semibold">Gross Sale</th>
                <th className="px-5 py-3.5 font-semibold">Commission (10%)</th>
                <th className="px-5 py-3.5 text-right font-semibold">Net Earnings (90%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    Loading sales...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    No paid sales recorded for your products yet.
                  </td>
                </tr>
              ) : (
                sales.map((sale, idx) => (
                  <tr key={`${sale.orderId}-${idx}`} className="hover:bg-background/60">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-foreground">
                      {sale.orderNumber}
                    </td>
                    <td className="max-w-[240px] truncate px-5 py-4 font-medium text-foreground">
                      {sale.productName}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(sale.purchaseDate)}
                    </td>
                    <td className="px-5 py-4 text-xs text-foreground">{sale.quantity}</td>
                    <td className="px-5 py-4 font-medium text-foreground">
                      ${sale.grossSale.toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      -${sale.commission.toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      ${sale.netEarnings.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
