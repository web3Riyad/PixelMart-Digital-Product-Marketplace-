"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Creator {
  sellerId: string;
  name: string;
  storeName: string;
  bio: string;
  image: string | null;
  publishedCount: number;
  totalSales: number;
}

function CreatorCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col rounded-2xl border border-border bg-background p-6 dark:bg-surface">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 shrink-0 rounded-full bg-border" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-32 rounded bg-border" />
          <div className="h-3 w-20 rounded bg-border" />
        </div>
      </div>
      <div className="mt-4 h-3.5 w-full rounded bg-border" />
      <div className="mt-2 h-3.5 w-3/4 rounded bg-border" />
      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
        <div className="h-4 w-24 rounded bg-border" />
        <div className="h-8 w-24 rounded-lg bg-border" />
      </div>
    </div>
  );
}

export default function FeaturedCreatorsSection() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchCreators() {
      try {
        const res = await fetch(`${API_URL}/api/creators/featured`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        const data = await res.json();
        if (!active) return;
        setCreators(Array.isArray(data.creators) ? data.creators : []);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch featured creators:", err);
        if (!active) return;
        setError(
          "Could not load featured creators. Make sure the API server is running on port 5000."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchCreators();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <section
      aria-labelledby="featured-creators-heading"
      className="filter-product-section border-b border-border py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <span className="inline-block rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-primary dark:bg-surface">
              Verified Sellers
            </span>
            <h2
              id="featured-creators-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Featured Creators
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-muted sm:text-base">
              Independent designers and developers publishing high-quality
              digital assets on PixelMart.
            </p>
          </div>

          <Link
            href="/become-seller"
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Become a Seller
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <CreatorCardSkeleton key={i} />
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
        {!loading && !error && creators.length === 0 && (
          <div className="rounded-2xl border border-border bg-background p-10 text-center dark:bg-surface">
            <p className="text-sm text-muted">
              No featured creators are available yet.
            </p>
          </div>
        )}

        {/* Creator Cards */}
        {!loading && !error && creators.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {creators.map((creator, index) => (
              <motion.article
                key={creator.sellerId || creator.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(index * 0.08, 0.3),
                  ease: "easeOut",
                }}
                whileHover={{ y: -4 }}
                className="flex h-full flex-col rounded-2xl border border-border bg-background p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-surface"
              >
                <div className="flex items-center gap-4">
                  {creator.image ? (
                    <Image
                      src={creator.image}
                      alt={creator.storeName || creator.name}
                      width={56}
                      height={56}
                      className="h-14 w-14 shrink-0 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                      {(creator.storeName || creator.name).charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-foreground">
                      {creator.storeName || creator.name}
                    </h3>
                    <p className="truncate text-xs font-medium text-muted">
                      @{creator.name}
                    </p>
                  </div>
                </div>

                {creator.bio && (
                  <p className="mt-4 mb-5 line-clamp-2 text-sm leading-relaxed text-muted">
                    {creator.bio}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {creator.publishedCount}{" "}
                      <span className="font-normal text-muted">
                        {creator.publishedCount === 1 ? "Product" : "Products"}
                      </span>
                    </p>
                    <p className="text-xs text-muted">
                      {creator.totalSales} total sales
                    </p>
                  </div>

                  <Link
                    href={`/products?search=${encodeURIComponent(creator.name)}`}
                    className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary/40 dark:bg-background"
                  >
                    View Assets
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
