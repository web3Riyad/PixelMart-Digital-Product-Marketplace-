"use client";
import { authFetch } from "@/lib/api-client";

import Image from "next/image";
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

export default function AdminArchivePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [feedback, setFeedback] = useState<string | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/products`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) {
          const all: Product[] = Array.isArray(data.products) ? data.products : [];
          setProducts(all.filter((p) => p.status === "archived"));
        }
      } catch (err) {
        console.error("Failed to fetch archived products:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRestore = async (id: string) => {
    const res = await authFetch(`${API_URL}/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "pending" }),
    });
    if (!res.ok) {
      setFeedback("Failed to restore product.");
      return;
    }
    setFeedback("Product restored to Pending in Products list.");
    setViewingProduct(null);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`${API_URL}/api/admin/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback("Failed to delete product.");
      return;
    }
    setFeedback("Archived product permanently deleted.");
    setViewingProduct(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Archived Products ({products.length})
        </h2>
        <p className="mt-1 text-sm text-muted">
          Products removed from the main catalog. Restore any item back to Pending review or permanently delete it.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Seller</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Archived On</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted">
                    Loading archived products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted">
                    No archived products right now.
                  </td>
                </tr>
              ) : (
                products
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((p) => (
                  <tr key={p._id} className="hover:bg-background/60">
                    <td className="max-w-[240px] truncate px-5 py-4 font-semibold text-foreground">
                      {p.name}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">{p.sellerName}</td>
                    <td className="px-5 py-4 text-xs text-muted">{p.category}</td>
                    <td className="px-5 py-4 font-semibold text-foreground">
                      ${p.discountPrice ?? p.price}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(p.updatedAt || p.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingProduct(p)}
                          className="rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRestore(p._id)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id)}
                          className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-rose-400"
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
        totalItems={products.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Preview Modal */}
      {viewingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl dark:bg-surface">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  {viewingProduct.name}
                </h3>
                <p className="text-xs text-muted">
                  by {viewingProduct.sellerName} • {viewingProduct.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                aria-label="Close preview"
                className="rounded-lg p-1 text-muted hover:text-foreground"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-surface">
                <Image
                  src={viewingProduct.thumbnail}
                  alt={viewingProduct.name}
                  fill
                  unoptimized
                  sizes="560px"
                  className="object-cover"
                />
              </div>
              <p className="text-sm text-foreground">{viewingProduct.shortDescription}</p>
              <p className="text-xs leading-relaxed text-muted">
                {viewingProduct.fullDescription}
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => handleRestore(viewingProduct._id)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Restore to Pending
              </button>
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
      )}
    </div>
  );
}
