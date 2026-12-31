"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";
import type { Product } from "@/types/product";
import ProductCard from "./ProductCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Review {
  _id: string;
  productId: string;
  productName: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ToastState {
  type: "success" | "info" | "error";
  message: string;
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

function formatDate(dateString?: string): string {
  if (!dateString) return "Recently updated";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "Recently updated";
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ProductDetailsClient({ id }: { id: string }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [inCart, setInCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  const sessionUser = session?.user as
    | { name?: string; email?: string; role?: string }
    | undefined;

  const isGuest = !sessionUser;
  const userEmail = sessionUser?.email?.toLowerCase() || "";
  const cartKey = userEmail ? `pixelmart-cart:${userEmail}` : null;
  const isOwnProduct =
    Boolean(sessionUser?.email) &&
    Boolean(product?.sellerEmail) &&
    sessionUser?.email === product?.sellerEmail;

  const showToast = (type: ToastState["type"], message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        const res = await fetch(`${API_URL}/api/products/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });

        if (res.status === 404) {
          if (active) setNotFoundState(true);
          return;
        }
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }

        const data = await res.json();
        if (!active) return;

        const fetchedProduct: Product | null = data.product || null;
        setProduct(fetchedProduct);
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        if (fetchedProduct?.thumbnail) {
          setSelectedImage(fetchedProduct.thumbnail);
        }

        // Load similar recommended products in background
        fetch(`${API_URL}/api/products/${encodeURIComponent(id)}/similar`)
          .then((r) => (r.ok ? r.json() : null))
          .then((simData) => {
            if (active && Array.isArray(simData?.products)) {
              setSimilarProducts(simData.products);
            }
          })
          .catch(() => {});

        // Check if already in logged-in user's individual cart
        if (cartKey) {
          try {
            const raw = window.localStorage.getItem(cartKey);
            const cart: Array<{ _id: string }> = raw ? JSON.parse(raw) : [];
            if (fetchedProduct) {
              setInCart(cart.some((item) => item._id === fetchedProduct._id));
            }
          } catch {
            // ignore storage errors
          }
        } else {
          setInCart(false);
        }
      } catch (err) {
        console.error("Failed to fetch product details:", err);
        if (active) {
          setError(
            "Could not load product details. Make sure the API server is running on port 5000."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [id, cartKey]);

  const addToLocalCart = (item: Product) => {
    if (!cartKey) return;
    try {
      const raw = window.localStorage.getItem(cartKey);
      const cart: Array<{
        _id: string;
        name: string;
        price: number;
        discountPrice: number | null;
        thumbnail: string;
        sellerName: string;
        fileType: string;
      }> = raw ? JSON.parse(raw) : [];

      if (!cart.some((entry) => entry._id === item._id)) {
        cart.push({
          _id: item._id,
          name: item.name,
          price: item.price,
          discountPrice: item.discountPrice,
          thumbnail: item.thumbnail,
          sellerName: item.sellerName,
          fileType: item.fileType,
        });
        window.localStorage.setItem(cartKey, JSON.stringify(cart));
        window.dispatchEvent(new Event("pixelmart-cart-updated"));
      }
      setInCart(true);
    } catch {
      // ignore storage errors
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (isGuest) {
      router.push(`/login?redirect=/products/${encodeURIComponent(product._id)}`);
      return;
    }
    if (isOwnProduct) {
      showToast("info", "Sellers cannot purchase their own products.");
      return;
    }
    addToLocalCart(product);
    showToast("success", "Added to your cart!");
  };

  const handleBuyNow = async () => {
    if (!product) return;
    if (isGuest) {
      router.push(`/login?redirect=/products/${encodeURIComponent(product._id)}`);
      return;
    }
    if (isOwnProduct) {
      showToast("info", "Sellers cannot purchase their own products.");
      return;
    }

    setBuyingNow(true);
    try {
      const res = await authFetch(`${API_URL}/api/payments/create-checkout-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: [product._id],
          buyerId: (sessionUser as { id?: string } | undefined)?.id,
          buyerName: sessionUser?.name,
          buyerEmail: sessionUser?.email,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        showToast("error", data.error || "Could not start Stripe checkout.");
        return;
      }
      window.location.assign(data.url);
    } catch (err) {
      console.error("Buy Now error:", err);
      showToast("error", "Could not connect to the payment server.");
    } finally {
      setBuyingNow(false);
    }
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid animate-pulse gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="aspect-[16/10] w-full rounded-2xl bg-border" />
            <div className="grid grid-cols-3 gap-3">
              <div className="aspect-[4/3] rounded-xl bg-border" />
              <div className="aspect-[4/3] rounded-xl bg-border" />
              <div className="aspect-[4/3] rounded-xl bg-border" />
            </div>
          </div>
          <div className="space-y-4 lg:col-span-5">
            <div className="h-6 w-28 rounded bg-border" />
            <div className="h-10 w-3/4 rounded bg-border" />
            <div className="h-24 w-full rounded bg-border" />
            <div className="h-64 w-full rounded-2xl bg-border" />
          </div>
        </div>
      </section>
    );
  }

  if (notFoundState || (!error && !product)) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-foreground">Product Not Found</h1>
        <p className="mt-3 text-sm text-muted">
          This digital product may have been removed or is pending admin approval.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Back to Products
        </Link>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <p className="text-base font-medium text-foreground">{error}</p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Browse Products
        </Link>
      </section>
    );
  }

  const galleryImages = Array.from(
    new Set([product.thumbnail, ...(product.previewImages || [])].filter(Boolean))
  );

  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price;
  const subtotal = product.price;
  const discountAmount = hasDiscount ? product.price - (product.discountPrice as number) : 0;
  const finalAmount = subtotal - discountAmount;

  return (
    <section className="filter-product-section relative py-10 sm:py-14">
      {/* Floating Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            aria-live="polite"
            className={`fixed top-20 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg sm:right-6 ${
              toast.type === "success"
                ? "bg-emerald-600 text-white"
                : toast.type === "error"
                  ? "bg-red-600 text-white"
                  : "bg-primary text-primary-foreground"
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-primary">
            Products
          </Link>
          <span>/</span>
          <Link
            href={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-primary"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="truncate font-medium text-foreground">{product.name}</span>
        </nav>

        {/* Top Product Layout */}
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Column: Image Gallery + Description */}
          <div className="space-y-8 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="overflow-hidden rounded-2xl border border-border bg-background p-3 shadow-sm dark:bg-surface"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface dark:bg-background">
                <Image
                  src={selectedImage || product.thumbnail}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>

              {galleryImages.length > 1 && (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {galleryImages.map((imgUrl, idx) => {
                    const active = imgUrl === (selectedImage || product.thumbnail);
                    return (
                      <button
                        key={imgUrl}
                        type="button"
                        onClick={() => setSelectedImage(imgUrl)}
                        className={`relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition-all ${
                          active
                            ? "border-primary"
                            : "border-transparent opacity-75 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`${product.name} preview ${idx + 1}`}
                          fill
                          sizes="160px"
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>

            {/* Descriptions & Tags */}
            <div className="rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8 dark:bg-surface">
              <h2 className="text-xl font-bold text-foreground">
                About This Digital Product
              </h2>
              <p className="mt-3 text-sm font-medium leading-relaxed text-foreground/90 sm:text-base">
                {product.shortDescription}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
                {product.fullDescription}
              </p>

              {product.tags && product.tags.length > 0 && (
                <div className="mt-6 border-t border-border pt-5">
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
                    Tags
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/products?search=${encodeURIComponent(tag)}`}
                        className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-background"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Info, Order Summary & Actions */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-6 rounded-2xl border border-border bg-background p-6 shadow-md sm:p-7 dark:bg-surface">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="featured-badge rounded-full px-3 py-1 text-xs font-semibold text-white">
                    {product.category}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <StarRating rating={product.rating} />
                    <span>{Number(product.rating || 0).toFixed(1)}</span>
                    <span className="text-muted">({reviews.length})</span>
                  </div>
                </div>

                <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl">
                  {product.name}
                </h1>

                <p className="mt-2 text-sm text-muted">
                  Created by{" "}
                  <Link
                    href={`/products?search=${encodeURIComponent(product.sellerName)}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {product.storeName || product.sellerName}
                  </Link>{" "}
                  <span className="text-xs">(@{product.sellerName})</span>
                </p>
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4 text-xs dark:bg-background">
                <div>
                  <p className="text-muted">File Type</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {product.fileType}
                  </p>
                </div>
                <div>
                  <p className="text-muted">File Size</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {product.fileSize}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Total Sales</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {product.totalSales} downloads
                  </p>
                </div>
                <div>
                  <p className="text-muted">Last Updated</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {formatDate(product.updatedAt)}
                  </p>
                </div>
              </div>

              {/* Order Summary (Subtotal, Discount, Final Amount) */}
              <div className="space-y-2.5 border-t border-border pt-5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Order Summary
                </p>
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-medium text-foreground">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Applicable Discount</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    {discountAmount > 0 ? `-$${discountAmount.toFixed(2)}` : "$0.00"}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-border pt-3">
                  <span className="font-bold text-foreground">Final Amount</span>
                  <span className="text-2xl font-bold text-foreground">
                    ${finalAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5">
                {isOwnProduct && (
                  <p className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted dark:bg-background">
                    This is your own product listing. Sellers cannot purchase or
                    review their own products.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isOwnProduct || buyingNow}
                  className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isGuest
                    ? "Login to Buy Now"
                    : buyingNow
                      ? "Redirecting to Stripe..."
                      : `Buy Now — $${finalAmount.toFixed(2)}`}
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOwnProduct}
                  className="w-full rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:bg-background"
                >
                  {inCart ? "Added to Cart" : "Add to Cart"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Verified Customer Reviews */}
        <div className="mt-14 rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8 dark:bg-surface">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                Verified Customer Reviews ({reviews.length})
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Only eligible Buyers who have purchased this product can submit,
                edit, or delete a review.
              </p>
            </div>
            {reviews.length > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 dark:bg-background">
                <StarRating rating={product.rating} />
                <span className="text-sm font-bold text-foreground">
                  {Number(product.rating).toFixed(1)}
                </span>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-8 text-center dark:bg-background">
              <p className="text-sm text-muted">
                No verified reviews for this product yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {reviews.map((review) => (
                <article
                  key={review._id}
                  className="rounded-xl border border-border bg-surface p-5 dark:bg-background"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {(review.buyerName || "B").charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {review.buyerName}
                        </p>
                        <p className="text-[11px] text-muted">
                          Verified Buyer • {formatDate(review.createdAt)}
                        </p>
                      </div>
                    </div>
                    <StarRating rating={review.rating} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-foreground">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Similar Recommended Products */}
        {similarProducts.length > 0 && (
          <div className="mt-14">
            <h2 className="mb-6 text-xl font-bold text-foreground sm:text-2xl">
              Similar Recommended Products
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similarProducts.map((item, idx) => (
                <ProductCard key={item._id} product={item} index={idx} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
