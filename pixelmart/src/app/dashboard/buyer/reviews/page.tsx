"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Review {
  _id: string;
  productId: string;
  productName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface EligibleProduct {
  productId: string;
  productName: string;
  orderId: string;
}

export default function BuyerReviewsPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [eligibleProducts, setEligibleProducts] = useState<EligibleProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Create form
  const [selectedProductId, setSelectedProductId] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");

  // Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function load() {
      try {
        const res = await fetch(
          `${API_URL}/api/buyer/reviews?email=${encodeURIComponent(email || "")}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        const eligible = Array.isArray(data.eligibleProducts) ? data.eligibleProducts : [];
        setEligibleProducts(eligible);
        if (eligible.length > 0 && !selectedProductId) {
          setSelectedProductId(eligible[0].productId);
        }
      } catch (err) {
        console.error("Failed to fetch reviews:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email, reloadKey]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !selectedProductId || !newComment.trim()) return;
    const res = await authFetch(`${API_URL}/api/buyer/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        buyerName: session?.user?.name,
        buyerId: session?.user?.id,
        productId: selectedProductId,
        rating: newRating,
        comment: newComment.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "Failed to submit review.");
      return;
    }
    setNewComment("");
    setSelectedProductId("");
    setMessage("Review submitted successfully!");
    setReloadKey((k) => k + 1);
  };

  const handleSaveEdit = async (reviewId: string) => {
    if (!email || !editComment.trim()) return;
    const res = await authFetch(`${API_URL}/api/buyer/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        rating: editRating,
        comment: editComment.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "Failed to update review.");
      return;
    }
    setEditingId(null);
    setMessage("Review updated!");
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (reviewId: string) => {
    if (!email) return;
    const res = await fetch(
      `${API_URL}/api/buyer/reviews/${reviewId}?email=${encodeURIComponent(email)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      setMessage("Failed to delete review.");
      return;
    }
    setMessage("Review deleted.");
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          My Reviews
        </h2>
        <p className="mt-1 text-sm text-muted">
          Write, edit, or delete reviews for digital products you have purchased.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {message}
        </div>
      )}

      {/* Write New Review (only for purchased products not yet reviewed) */}
      {eligibleProducts.length > 0 && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-border bg-surface p-6"
        >
          <h3 className="text-base font-bold text-foreground">
            Write a Review for a Purchased Product
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted">
                Purchased Product
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              >
                {eligibleProducts.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.productName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted">
                Rating
              </label>
              <select
                value={newRating}
                onChange={(e) => setNewRating(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            rows={3}
            required
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your honest feedback about this product..."
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Submit Review
          </button>
        </form>
      )}

      {/* Existing Reviews List */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-foreground">
          Submitted Reviews ({reviews.length})
        </h3>
        {loading ? (
          <p className="text-sm text-muted">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
            You have not submitted any reviews yet.
          </div>
        ) : (
          reviews.map((review) => {
            const isEditing = editingId === review._id;
            return (
              <article
                key={review._id}
                className="rounded-2xl border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/products/${review.productId}`}
                    className="font-bold text-foreground hover:text-primary"
                  >
                    {review.productName}
                  </Link>
                  <span className="rounded-md bg-background px-2.5 py-0.5 text-xs font-semibold text-foreground">
                    ★ {review.rating} / 5
                  </span>
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-3">
                    <select
                      value={editRating}
                      onChange={(e) => setEditRating(Number(e.target.value))}
                      className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Star{r > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={3}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-4 py-2 text-sm text-foreground outline-none focus:border-primary"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(review._id)}
                        className="rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-border bg-background px-4 py-1.5 text-xs font-medium text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                    <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(review._id);
                          setEditRating(review.rating);
                          setEditComment(review.comment);
                        }}
                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(review._id)}
                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-red-600 hover:border-red-500/40 dark:text-rose-400"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
