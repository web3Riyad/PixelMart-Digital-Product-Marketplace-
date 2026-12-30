"use client";

import { motion } from "framer-motion";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Product } from "@/types/product";
import ProductCard from "./ProductCard";
import ProductSearchBar from "./ProductSearchBar";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Category {
  _id: string;
  name: string;
  slug: string;
}

const FILE_TYPE_OPTIONS = [
  "all",
  "ZIP",
  "FIG",
  "TS/JS",
  "SVG",
  "PSD",
  "PDF",
  "PPTX",
];

const RATING_OPTIONS = [
  { label: "Any rating", value: "" },
  { label: "4.5★ & up", value: "4.5" },
  { label: "4.0★ & up", value: "4" },
  { label: "3.5★ & up", value: "3.5" },
  { label: "3.0★ & up", value: "3" },
];

const SORT_OPTIONS = [
  { label: "Recently Added", value: "recent" },
  { label: "Best Selling / Most Popular", value: "popular" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
];

function ExploreCardSkeleton() {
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

export default function ExploreProductsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "all";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const rating = searchParams.get("rating") || "";
  const fileType = searchParams.get("fileType") || "all";
  const sort = searchParams.get("sort") || "recent";
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [minDraft, setMinDraft] = useState(minPrice);
  const [maxDraft, setMaxDraft] = useState(maxPrice);

  const updateParams = (updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === "" || val === "all") {
        params.delete(key);
      } else {
        params.set(key, String(val));
      }
    });
    const queryStr = params.toString();
    router.push(queryStr ? `${pathname}?${queryStr}` : pathname);
  };

  // Load active categories once
  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await fetch(`${API_URL}/api/categories`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  // Load filtered/sorted/paginated products from backend whenever URL query changes
  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const query = new URLSearchParams({
          limit: "12",
          page: String(page),
          sort,
        });
        if (search.trim()) query.set("search", search.trim());
        if (category && category !== "all") query.set("category", category);
        if (minPrice) query.set("minPrice", minPrice);
        if (maxPrice) query.set("maxPrice", maxPrice);
        if (rating) query.set("rating", rating);
        if (fileType && fileType !== "all") query.set("fileType", fileType);

        const res = await fetch(`${API_URL}/api/products?${query.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        const data = await res.json();
        if (!active) return;

        setProducts(Array.isArray(data.products) ? data.products : []);
        setTotal(Number(data.total) || 0);
        setTotalPages(Math.max(Number(data.totalPages) || 1, 1));
        setError(null);
      } catch (err) {
        console.error("Failed to load products:", err);
        if (!active) return;
        setError(
          "Could not load products. Make sure the API server is running on port 5000."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, [search, category, minPrice, maxPrice, rating, fileType, sort, page, reloadKey]);

  const handleApplyPrice = () => {
    setLoading(true);
    updateParams({
      minPrice: minDraft.trim() || null,
      maxPrice: maxDraft.trim() || null,
      page: 1,
    });
  };

  const handleResetFilters = () => {
    setLoading(true);
    setMinDraft("");
    setMaxDraft("");
    router.push(pathname);
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const hasActiveFilters =
    Boolean(search) ||
    category !== "all" ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    Boolean(rating) ||
    fileType !== "all";

  return (
    <section className="filter-product-section min-h-[70vh] py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header + Search */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="mb-8 rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8 dark:bg-surface"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
                Marketplace Catalog
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Explore Digital Products
              </h1>
              <p className="mt-1.5 text-sm text-muted sm:text-base">
                Browse approved templates, UI kits, source code, graphics,
                e-books, and presentation decks.
              </p>
            </div>

            <div className="w-full lg:max-w-md">
              <ProductSearchBar
                key={search}
                initialQuery={search}
                variant="surface"
                onSearch={(q) => {
                  setLoading(true);
                  updateParams({ search: q || null, page: 1 });
                }}
              />
            </div>
          </div>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 space-y-6 rounded-2xl border border-border bg-background p-5 shadow-sm dark:bg-surface">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Filters
                </h2>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <div>
                <label
                  htmlFor="filter-category"
                  className="mb-1.5 block text-xs font-semibold text-muted"
                >
                  Category
                </label>
                <select
                  id="filter-category"
                  value={category}
                  onChange={(e) => {
                    setLoading(true);
                    updateParams({ category: e.target.value, page: 1 });
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Range Filter */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-muted">
                  Price Range ($)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    value={minDraft}
                    onChange={(e) => setMinDraft(e.target.value)}
                    aria-label="Minimum price"
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    value={maxDraft}
                    onChange={(e) => setMaxDraft(e.target.value)}
                    aria-label="Maximum price"
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPrice}
                  className="mt-2 w-full rounded-lg border border-border bg-surface py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40 dark:bg-background"
                >
                  Apply Price
                </button>
              </div>

              {/* Rating Filter */}
              <div>
                <label
                  htmlFor="filter-rating"
                  className="mb-1.5 block text-xs font-semibold text-muted"
                >
                  Minimum Rating
                </label>
                <select
                  id="filter-rating"
                  value={rating}
                  onChange={(e) => {
                    setLoading(true);
                    updateParams({ rating: e.target.value || null, page: 1 });
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                >
                  {RATING_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* File Type Filter */}
              <div>
                <label
                  htmlFor="filter-filetype"
                  className="mb-1.5 block text-xs font-semibold text-muted"
                >
                  File Type
                </label>
                <select
                  id="filter-filetype"
                  value={fileType}
                  onChange={(e) => {
                    setLoading(true);
                    updateParams({ fileType: e.target.value, page: 1 });
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                >
                  {FILE_TYPE_OPTIONS.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft === "all" ? "All File Types" : ft}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </aside>

          {/* Main Products Grid */}
          <div className="lg:col-span-9">
            {/* Toolbar: Count & Sort */}
            <div className="mb-5 flex flex-col gap-3 rounded-xl border border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:bg-surface">
              <p className="text-sm text-muted">
                {loading ? (
                  "Loading products..."
                ) : (
                  <>
                    Showing{" "}
                    <span className="font-semibold text-foreground">
                      {products.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-foreground">{total}</span>{" "}
                    approved {total === 1 ? "product" : "products"}
                    {search && (
                      <>
                        {" "}
                        for &ldquo;
                        <span className="font-semibold text-primary">
                          {search}
                        </span>
                        &rdquo;
                      </>
                    )}
                  </>
                )}
              </p>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-products"
                  className="shrink-0 text-xs font-semibold text-muted"
                >
                  Sort by:
                </label>
                <select
                  id="sort-products"
                  value={sort}
                  onChange={(e) => {
                    setLoading(true);
                    updateParams({ sort: e.target.value, page: 1 });
                  }}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ExploreCardSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Error State */}
            {!loading && error && (
              <div className="rounded-2xl border border-border bg-background p-12 text-center dark:bg-surface">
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
              <div className="rounded-2xl border border-border bg-background p-12 text-center dark:bg-surface">
                <h3 className="text-lg font-bold text-foreground">
                  No matching products found
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Try adjusting your search keywords, price range, or filter
                  selections to discover more digital assets.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            )}

            {/* Product Grid */}
            {!loading && !error && products.length > 0 && (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product, index) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      index={index}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="mt-10 flex flex-wrap items-center justify-center gap-2"
                  >
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => {
                        setLoading(true);
                        updateParams({ page: page - 1 });
                      }}
                      className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 dark:bg-surface"
                    >
                      Previous
                    </button>

                    {Array.from({ length: totalPages }).map((_, i) => {
                      const pageNum = i + 1;
                      const isCurrent = pageNum === page;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => {
                            if (isCurrent) return;
                            setLoading(true);
                            updateParams({ page: pageNum });
                          }}
                          className={`h-9 min-w-[2.25rem] rounded-lg px-3 text-sm font-semibold transition-colors ${
                            isCurrent
                              ? "bg-primary text-primary-foreground"
                              : "border border-border bg-background text-foreground hover:bg-surface dark:bg-surface"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => {
                        setLoading(true);
                        updateParams({ page: page + 1 });
                      }}
                      className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 dark:bg-surface"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
