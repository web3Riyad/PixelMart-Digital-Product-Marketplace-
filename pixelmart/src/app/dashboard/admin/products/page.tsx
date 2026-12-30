"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Product } from "@/types/product";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_STYLE: Record<string, string> = {
  approved: "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  rejected: "bg-red-500/15 text-red-700 dark:text-rose-400",
  archived: "bg-border text-muted",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`${API_URL}/api/admin/products`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setProducts(Array.isArray(data.products) ? data.products : []);
      } catch (err) {
        console.error("Failed to fetch products:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const updateStatus = async (id: string, status: string, rejectionReason?: string) => {
    setFeedback(null);
    const res = await fetch(`${API_URL}/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, rejectionReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Failed to update status.");
      return;
    }
    setRejectingId(null);
    setReason("");
    setFeedback(`Product marked as ${status}.`);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`${API_URL}/api/admin/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback("Failed to delete product.");
      return;
    }
    setFeedback("Product deleted.");
    setReloadKey((k) => k + 1);
  };

  const filtered =
    statusFilter === "all"
      ? products
      : products.filter((p) => p.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Product Management ({filtered.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            Approve, reject (with reason), archive, or delete submitted digital products.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Seller</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Submitted</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    Loading products...
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p._id} className="hover:bg-background/60">
                    <td className="px-5 py-4">
                      <p className="max-w-[220px] truncate font-semibold text-foreground">
                        {p.name}
                      </p>
                      {p.status === "rejected" && p.rejectionReason && (
                        <p className="mt-1 max-w-[240px] text-xs text-red-600 dark:text-rose-400">
                          {p.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">{p.sellerName}</td>
                    <td className="px-5 py-4 text-xs text-muted">{p.category}</td>
                    <td className="px-5 py-4 font-semibold text-foreground">
                      ${p.discountPrice ?? p.price}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_STYLE[p.status] || STATUS_STYLE.pending
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(p.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        {p.status === "approved" && (
                          <Link
                            href={`/products/${p._id}`}
                            className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground"
                          >
                            View
                          </Link>
                        )}
                        {p.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => updateStatus(p._id, "approved")}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Approve
                          </button>
                        )}
                        {p.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(p._id);
                              setReason("");
                            }}
                            className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-rose-400"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateStatus(p._id, "archived")}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted"
                        >
                          Archive
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id)}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-red-600 dark:text-rose-400"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rejection Reason Modal */}
      {rejectingId && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-background p-6 shadow-xl dark:bg-surface">
            <h3 className="text-lg font-bold text-foreground">Reject Product</h3>
            <p className="text-xs text-muted">
              Provide a clear rejection reason so the Seller knows what to fix.
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Missing preview screenshots or license info..."
              className="w-full rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground dark:bg-background"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => updateStatus(rejectingId, "rejected", reason)}
                className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
