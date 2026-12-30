"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Product } from "@/types/product";
import ProductCard from "./ProductCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function TrendingCardSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col overflow-hidden rounded-2xl border border-border bg-background dark:bg-surface">
      <div className="aspect-[4/3] w-full bg-surface dark:bg-background" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex justify-between">
          <div className="h-3.5 w-24 rounded bg-border" />
          <div className="h-3.5 w-10 rounded bg-border" />
        </div>
        <div className="h-5 w-4/5 rounded bg-border" />
        <div className="h-3.5 w-1/2 rounded bg-border" />
        <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
          <div className="h-6 w-16 rounded bg-border" />
          <div className="h-8 w-28 rounded-lg bg-border" />
        </div>
      </div>
    </div>
  );
}

export default function TrendingProductsSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchTrending() {
      try {
        const res = await fetch(`${API_URL}/api/products/trending?limit=6`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        const data = await res.json();
        if (!active) return;
        setProducts(Array.isArray(data.products) ? data.products : []);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch trending products:", err);
        if (!active) return;
        setError(
          "Could not load trending products. Make sure the API server is running on port 5000."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTrending();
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
      aria-labelledby="trending-products-heading"
      className="border-b border-border bg-background py-16 sm:py-20"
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-primary">
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M22 7 13.5 15.5l-5-5L2 17" />
                <path d="M16 7h6v6" />
              </svg>
              Trending Now
            </span>
            <h2
              id="trending-products-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Trending Products
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-muted sm:text-base">
              Most popular approved digital products ranked by total verified
              sales.
            </p>
          </div>

          <Link
            href="/products?sort=popular"
            className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-primary/40"
          >
            View Best Sellers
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <TrendingCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center">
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
        {!loading && !error && products.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center">
            <p className="text-sm text-muted">
              No trending products are available yet.
            </p>
          </div>
        )}

        {/* Trending Product Cards */}
        {!loading && !error && products.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => (
              <ProductCard
                key={product._id}
                product={product}
                showSales
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
