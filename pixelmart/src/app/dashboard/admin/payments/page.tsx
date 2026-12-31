"use client";
import { authFetch } from "@/lib/api-client";
import Pagination from "@/components/Pagination";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Payment {
  _id: string;
  transactionId: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  paymentGateway: string;
  amount: number;
  paymentStatus: string;
  validationDate: string;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/payments`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setPayments(Array.isArray(data.payments) ? data.payments : []);
      } catch (err) {
        console.error("Failed to fetch payments:", err);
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
  const filtered = payments.filter((p) => {
    const matchSearch = !q || p.transactionId.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || p.paymentStatus === statusFilter;
    return matchSearch && matchStatus;
  });
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Payment Management ({filtered.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            Audit verified payment gateway transactions without exposing sensitive data.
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
            placeholder="Search Transaction ID"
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
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Transaction ID</th>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Buyer</th>
                <th className="px-5 py-3.5 font-semibold">Gateway</th>
                <th className="px-5 py-3.5 font-semibold">Amount</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Validated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    Loading payments...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => (
                  <tr key={p._id} className="hover:bg-background/60">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-foreground">
                      {p.transactionId}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-muted">
                      {p.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">{p.buyerEmail}</td>
                    <td className="px-5 py-4 text-xs font-semibold text-foreground">
                      {p.paymentGateway}
                    </td>
                    <td className="px-5 py-4 font-semibold text-foreground">
                      ${p.amount.toFixed(2)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700 dark:text-emerald-400">
                        {p.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(p.validationDate)}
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
