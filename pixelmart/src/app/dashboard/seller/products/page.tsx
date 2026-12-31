"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";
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

export default function SellerMyProductsPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email?.toLowerCase() || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDiscount, setEditDiscount] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function load() {
      try {
        const res = await fetch(
          `${API_URL}/api/seller/products?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setProducts(Array.isArray(data.products) ? data.products : []);
      } catch (err) {
        console.error("Failed to fetch seller products:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [email, reloadKey]);

  const handleSaveEdit = async () => {
    if (!editing || !email) return;
    const res = await authFetch(`${API_URL}/api/seller/products/${editing._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sellerEmail: email,
        name: editName,
        price: editPrice,
        discountPrice: editDiscount,
      }),
    });
    if (!res.ok) {
      setFeedback("Failed to update product.");
      return;
    }
    setEditing(null);
    setFeedback("Product updated and returned to Pending for re-approval.");
    setReloadKey((k) => k + 1);
  };

  const handleArchive = async (id: string) => {
    if (!email) return;
    await authFetch(`${API_URL}/api/seller/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sellerEmail: email, action: "archive" }),
    });
    setFeedback("Product archived.");
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (id: string) => {
    if (!email) return;
    await fetch(
      `${API_URL}/api/seller/products/${id}?email=${encodeURIComponent(email)}`,
      { method: "DELETE" }
    );
    setFeedback("Product deleted.");
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            My Products ({products.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            Manage your submitted digital products and check approval status.
          </p>
        </div>
        <Link
          href="/dashboard/seller/products/add"
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          + Add New Product
        </Link>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Product Name</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Sales</th>
                <th className="px-5 py-3.5 font-semibold">Rating</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Created</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-muted">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-muted">
                    No products yet. Add your first digital asset!
                  </td>
                </tr>
              ) : (
                products
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((p) => (
                  <tr key={p._id} className="hover:bg-background/60">
                    <td className="px-5 py-4">
                      <p className="max-w-[220px] truncate font-semibold text-foreground">
                        {p.name}
                      </p>
                      {p.status === "rejected" && p.rejectionReason && (
                        <p className="mt-1 max-w-[260px] text-xs text-red-600 dark:text-rose-400">
                          Reason: {p.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">{p.category}</td>
                    <td className="px-5 py-4 font-semibold text-foreground">
                      ${p.discountPrice ?? p.price}
                    </td>
                    <td className="px-5 py-4 text-xs text-foreground">{p.totalSales}</td>
                    <td className="px-5 py-4 text-xs text-foreground">
                      ★ {Number(p.rating || 0).toFixed(1)}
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
                            className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:text-primary"
                          >
                            View
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(p);
                            setEditName(p.name);
                            setEditPrice(String(p.price));
                            setEditDiscount(
                              p.discountPrice !== null ? String(p.discountPrice) : ""
                            );
                          }}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:text-primary"
                        >
                          Edit
                        </button>
                        {p.status !== "archived" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(p._id)}
                            className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted hover:text-foreground"
                          >
                            Archive
                          </button>
                        )}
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
        totalItems={products.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Edit Modal */}
      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-background p-6 shadow-xl dark:bg-surface">
            <h3 className="text-lg font-bold text-foreground">Edit Product</h3>
            <p className="text-xs text-muted">
              Saving changes returns this product to <strong>Pending</strong> for
              Admin re-approval.
            </p>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground dark:bg-background"
              placeholder="Product Name"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground dark:bg-background"
                placeholder="Regular Price"
              />
              <input
                type="number"
                value={editDiscount}
                onChange={(e) => setEditDiscount(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground dark:bg-background"
                placeholder="Discount Price"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
