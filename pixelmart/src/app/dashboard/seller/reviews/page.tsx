"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Review {
  _id: string;
  productId: string;
  productName: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ProductOption {
  _id: string;
  name: string;
}

export default function SellerReviewsPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email?.toLowerCase() || "";

  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [productFilter, setProductFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!email) return;
    let active = true;
    async function load() {
      try {
        const res = await authFetch(
          `${API_URL}/api/seller/reviews?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setProducts(Array.isArray(data.products) ? data.products : []);
      } catch (err) {
        console.error("Failed to fetch seller reviews:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [email]);

  const filtered = reviews.filter((r) => {
    const matchProduct = productFilter === "all" || r.productId === productFilter;
    const matchRating = ratingFilter === "all" || Number(r.rating) === Number(ratingFilter);
    return matchProduct && matchRating;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Product Reviews
          </h2>
          <p className="mt-1 text-sm text-muted">
            Read-only feedback submitted by verified buyers on your products.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground"
          >
            <option value="all">All Products</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground"
          >
            <option value="all">All Ratings</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={String(r)}>
                {r} Star{r > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted">Loading reviews...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
          No customer reviews match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((review) => (
            <article
              key={review._id}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-foreground">{review.productName}</p>
                  <p className="text-xs text-muted">by {review.buyerName}</p>
                </div>
                <span className="rounded-md bg-background px-2.5 py-0.5 text-xs font-semibold text-foreground">
                  ★ {review.rating} / 5
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                &ldquo;{review.comment}&rdquo;
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
