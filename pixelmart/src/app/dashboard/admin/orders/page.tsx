"use client";
import { authFetch } from "@/lib/api-client";
import Pagination from "@/components/Pagination";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Order {
  _id: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  items: Array<{ productName: string }>;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/orders`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = orders.filter((o) => {
    const matchSearch =
      !q ||
      (o.orderNumber || "").toLowerCase().includes(q) ||
      (o.buyerEmail || "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || o.orderStatus === statusFilter;
    return matchSearch && matchStatus;
  });
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Order Management ({filtered.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            Read-only audit of platform orders. Unverified orders cannot be manually marked as paid.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Order ID or Buyer Email"
            className="rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Buyer</th>
                <th className="px-5 py-3.5 font-semibold">Products</th>
                <th className="px-5 py-3.5 font-semibold">Total</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted">
                    Loading orders...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted">
                    No orders match your search.
                  </td>
                </tr>
              ) : (
                paginated.map((o) => (
                  <tr key={o._id} className="hover:bg-background/60">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-foreground">
                      {o.orderNumber}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-foreground">{o.buyerName}</p>
                      <p className="text-xs text-muted">{o.buyerEmail}</p>
                    </td>
                    <td className="max-w-[240px] truncate px-5 py-4 text-xs text-muted">
                      {o.items?.map((i) => i.productName).join(", ")}
                    </td>
                    <td className="px-5 py-4 font-semibold text-foreground">
                      ${Number(o.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700 dark:text-emerald-400">
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(o.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        currentPage={page}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
