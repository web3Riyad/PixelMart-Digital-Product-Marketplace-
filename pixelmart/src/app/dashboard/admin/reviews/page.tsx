"use client";
import { authFetch } from "@/lib/api-client";
import Pagination from "@/components/Pagination";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Review {
  _id: string;
  productName: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/reviews`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setReviews(Array.isArray(data.reviews) ? data.reviews : []);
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
  }, [reloadKey]);

  const handleRemove = async (id: string) => {
    const res = await authFetch(`${API_URL}/api/admin/reviews/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason.trim() || "Violates platform rules" }),
    });
    if (!res.ok) {
      setFeedback("Failed to remove review.");
      return;
    }
    setRemovingId(null);
    setReason("");
    setFeedback("Review removed and moderation reason logged.");
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Review Moderation ({reviews.length})
        </h2>
        <p className="mt-1 text-sm text-muted">
          Inspect customer reviews and remove any content that violates platform rules.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
          No customer reviews found.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews
            .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
            .map((review) => (
            <article key={review._id} className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-foreground">{review.productName}</p>
                  <p className="text-xs text-muted">
                    by {review.buyerName} • {formatDate(review.createdAt)} • ★ {review.rating}/5
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRemovingId(review._id);
                    setReason("");
                  }}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-rose-400"
                >
                  Remove
                </button>
              </div>
              <p className="mt-3 text-sm text-muted">&ldquo;{review.comment}&rdquo;</p>

              {removingId === review._id && (
                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Moderation reason..."
                    className="flex-1 rounded-xl border border-border bg-background px-4 py-2 text-sm text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(review._id)}
                    className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Confirm Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemovingId(null)}
                    className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </article>
          ))}
          <Pagination
            currentPage={page}
            totalItems={reviews.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
