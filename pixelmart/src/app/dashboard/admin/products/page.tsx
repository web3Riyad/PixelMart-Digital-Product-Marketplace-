"use client";
import { authFetch } from "@/lib/api-client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Pagination from "@/components/Pagination";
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
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/products`, { cache: "no-store" });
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
    const res = await authFetch(`${API_URL}/api/admin/products/${id}`, {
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
    setFeedback(
      status === "archived"
        ? "Product moved to Archive."
        : `Product marked as ${status}.`
    );
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`${API_URL}/api/admin/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback("Failed to delete product.");
      return;
    }
    setFeedback("Product deleted.");
    setReloadKey((k) => k + 1);
  };

  const activeProducts = products.filter((p) => p.status !== "archived");
  const filtered =
    statusFilter === "all"
      ? activeProducts
      : activeProducts.filter((p) => p.status === statusFilter);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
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
                paginated.map((p) => (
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
                        <button
                          type="button"
                          onClick={() => setViewingProduct(p)}
                          className="rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                          View
                        </button>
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

      <Pagination
        currentPage={page}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Product Preview Modal (works for pending, rejected, archived & approved) */}
      {viewingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl dark:bg-surface">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    STATUS_STYLE[viewingProduct.status] || STATUS_STYLE.pending
                  }`}
                >
                  {viewingProduct.status}
                </span>
                <h3 className="mt-2 text-xl font-bold text-foreground">
                  {viewingProduct.name}
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  by {viewingProduct.storeName || viewingProduct.sellerName} (
                  {viewingProduct.sellerEmail}) • {viewingProduct.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-foreground"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Thumbnail */}
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-surface">
                <Image
                  src={viewingProduct.thumbnail}
                  alt={viewingProduct.name}
                  fill
                  unoptimized
                  sizes="640px"
                  className="object-cover"
                />
              </div>

              {/* Preview Images */}
              {viewingProduct.previewImages && viewingProduct.previewImages.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {viewingProduct.previewImages.map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl}-${idx}`}
                      className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface"
                    >
                      <Image
                        src={imgUrl}
                        alt={`${viewingProduct.name} preview ${idx + 1}`}
                        fill
                        unoptimized
                        sizes="200px"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4 text-xs sm:grid-cols-4 dark:bg-background">
                <div>
                  <p className="text-muted">Regular Price</p>
                  <p className="mt-0.5 font-bold text-foreground">
                    ${viewingProduct.price}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Discount Price</p>
                  <p className="mt-0.5 font-bold text-foreground">
                    {viewingProduct.discountPrice !== null &&
                    viewingProduct.discountPrice !== undefined
                      ? `$${viewingProduct.discountPrice}`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">File Type</p>
                  <p className="mt-0.5 font-bold text-foreground">
                    {viewingProduct.fileType}
                  </p>
                </div>
                <div>
                  <p className="text-muted">File Size</p>
                  <p className="mt-0.5 font-bold text-foreground">
                    {viewingProduct.fileSize}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Short Description
                </p>
                <p className="text-foreground">{viewingProduct.shortDescription}</p>
                <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  Full Description
                </p>
                <p className="leading-relaxed text-muted">
                  {viewingProduct.fullDescription}
                </p>
              </div>

              {viewingProduct.fileKey && (
                <div className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs dark:bg-background">
                  <span className="font-semibold text-muted">Storage File Key: </span>
                  <span className="font-mono text-foreground">{viewingProduct.fileKey}</span>
                </div>
              )}

              {viewingProduct.tags && viewingProduct.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {viewingProduct.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-muted dark:bg-background"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {viewingProduct.status === "rejected" && viewingProduct.rejectionReason && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-700 dark:text-rose-400">
                  <strong>Rejection Reason:</strong> {viewingProduct.rejectionReason}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              {viewingProduct.status === "approved" ? (
                <Link
                  href={`/products/${viewingProduct._id}`}
                  target="_blank"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Open Public Page ↗
                </Link>
              ) : (
                <span />
              )}

              <div className="flex flex-wrap gap-2">
                {viewingProduct.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => {
                      updateStatus(viewingProduct._id, "approved");
                      setViewingProduct(null);
                    }}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Approve Product
                  </button>
                )}
                {viewingProduct.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = viewingProduct._id;
                      setViewingProduct(null);
                      setRejectingId(targetId);
                      setReason("");
                    }}
                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-600 dark:text-rose-400"
                  >
                    Reject Product
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingProduct(null)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
