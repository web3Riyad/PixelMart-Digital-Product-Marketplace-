"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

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

function StarRating({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          className={`h-4 w-4 ${
            i < filled
              ? "fill-[#D97706] text-[#D97706]"
              : "fill-transparent text-border"
          }`}
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </div>
  );
}

function ReviewCardSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col rounded-2xl border border-border bg-background p-6 dark:bg-surface">
      <div className="h-4 w-24 rounded bg-border" />
      <div className="mt-4 h-3.5 w-full rounded bg-border" />
      <div className="mt-2 h-3.5 w-5/6 rounded bg-border" />
      <div className="mt-2 h-3.5 w-2/3 rounded bg-border" />
      <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
        <div className="h-10 w-10 rounded-full bg-border" />
        <div className="space-y-1.5">
          <div className="h-3.5 w-24 rounded bg-border" />
          <div className="h-3 w-36 rounded bg-border" />
        </div>
      </div>
    </div>
  );
}

export default function CustomerReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchReviews() {
      try {
        const res = await fetch(`${API_URL}/api/reviews/featured?limit=6`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        const data = await res.json();
        if (!active) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch reviews:", err);
        if (!active) return;
        setError(
          "Could not load customer reviews. Make sure the API server is running on port 5000."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchReviews();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const maxIndex = Math.max(reviews.length - 1, 0);

  useEffect(() => {
    if (isPaused || reviews.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, reviews.length, maxIndex]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  // Single-row ordered window starting from activeIndex (always shows 3 on lg, 2 on md, 1 on sm)
  const visibleReviews =
    reviews.length > 0
      ? Array.from({ length: Math.min(3, reviews.length) }).map(
          (_, offset) => reviews[(activeIndex + offset) % reviews.length]
        )
      : [];

  return (
    <section
      aria-labelledby="customer-reviews-heading"
      className="filter-product-section border-b border-border py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Carousel Controls */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <span className="inline-block rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-primary dark:bg-surface">
              Verified Feedback
            </span>
            <h2
              id="customer-reviews-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Customer Reviews
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-muted sm:text-base">
              Real feedback submitted by verified buyers who purchased and
              downloaded assets from PixelMart.
            </p>
          </div>

          {!loading && !error && reviews.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous review"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-surface"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next review"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-surface"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
          )}
        </motion.div>

        {/* Loading State (Single Row) */}
        {loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <ReviewCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-border bg-background p-10 text-center dark:bg-surface">
            <p className="text-sm font-medium text-foreground">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && reviews.length === 0 && (
          <div className="rounded-2xl border border-border bg-background p-10 text-center dark:bg-surface">
            <p className="text-sm text-muted">
              No customer reviews have been submitted yet.
            </p>
          </div>
        )}

        {/* Single-Row Reviews Carousel */}
        {!loading && !error && reviews.length > 0 && (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleReviews.map((review, idx) => (
                <motion.article
                  key={`${review._id}-${activeIndex}`}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05, ease: "easeOut" }}
                  whileHover={{ y: -4 }}
                  className={`flex h-full flex-col rounded-2xl border border-border bg-background p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-surface ${
                    idx === 1 ? "hidden md:flex" : idx === 2 ? "hidden lg:flex" : "flex"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StarRating rating={review.rating} />
                    <span className="text-xs font-semibold text-muted">
                      {Number(review.rating).toFixed(1)} / 5
                    </span>
                  </div>

                  <p className="mt-4 mb-5 flex-1 text-sm leading-relaxed text-foreground">
                    &ldquo;{review.comment}&rdquo;
                  </p>

                  <div className="mt-auto flex items-center gap-3 border-t border-border pt-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {(review.buyerName || "B").charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {review.buyerName}
                        </p>
                        <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[10px] font-medium text-primary dark:bg-background">
                          Verified
                        </span>
                      </div>
                      <Link
                        href={`/products/${review.productId}`}
                        className="block truncate text-xs text-muted transition-colors hover:text-primary"
                      >
                        {review.productName}
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>

            {/* Dot Indicators */}
            {reviews.length > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                {reviews.map((review, idx) => (
                  <button
                    key={review._id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Show review ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === activeIndex
                        ? "w-7 bg-primary"
                        : "w-2 bg-border hover:bg-muted"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
