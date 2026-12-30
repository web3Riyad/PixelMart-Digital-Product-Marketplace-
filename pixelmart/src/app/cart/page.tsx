"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

interface CartItem {
  _id: string;
  name: string;
  price: number;
  discountPrice: number | null;
  thumbnail: string;
  sellerName: string;
  fileType: string;
}

function readCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem("pixelmart-cart");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function CartPage() {
  const { data: session } = authClient.useSession();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setItems(readCart());
      setLoaded(true);
    };
    const id = window.setTimeout(sync, 0);
    window.addEventListener("pixelmart-cart-updated", sync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pixelmart-cart-updated", sync);
    };
  }, []);

  const updateCart = (next: CartItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem("pixelmart-cart", JSON.stringify(next));
      window.dispatchEvent(new Event("pixelmart-cart-updated"));
    } catch {
      // ignore storage errors
    }
  };

  const handleRemove = (id: string) => {
    updateCart(items.filter((item) => item._id !== id));
  };

  const handleClear = () => {
    updateCart([]);
  };

  const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const finalAmount = items.reduce(
    (sum, item) =>
      sum +
      Number(
        item.discountPrice !== null && item.discountPrice !== undefined
          ? item.discountPrice
          : item.price || 0
      ),
    0
  );
  const discount = Math.max(subtotal - finalAmount, 0);

  return (
    <section className="filter-product-section min-h-[70vh] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
              Shopping Cart
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              My Cart ({items.length})
            </h1>
            <p className="mt-1 text-sm text-muted">
              Review your selected digital products before proceeding to checkout.
            </p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="w-fit rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-muted transition-colors hover:border-red-500/40 hover:text-red-600 dark:bg-surface"
            >
              Clear Cart
            </button>
          )}
        </div>

        {notice && (
          <div className="mb-6 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-foreground dark:bg-surface">
            {notice}
          </div>
        )}

        {!loaded ? (
          <p className="text-sm text-muted">Loading your cart...</p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-background p-12 text-center dark:bg-surface">
            <h2 className="text-lg font-bold text-foreground">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Browse PixelMart&apos;s approved digital products and add templates,
              UI kits, source code, or graphics to your cart.
            </p>
            <Link
              href="/products"
              className="mt-6 inline-block rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="space-y-4 lg:col-span-8">
              {items.map((item, idx) => {
                const hasDiscount =
                  item.discountPrice !== null &&
                  item.discountPrice !== undefined &&
                  item.discountPrice < item.price;
                return (
                  <motion.article
                    key={item._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 shadow-sm sm:flex-row sm:items-center dark:bg-surface"
                  >
                    <Link
                      href={`/products/${item._id}`}
                      className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-surface sm:w-36 dark:bg-background"
                    >
                      <Image
                        src={item.thumbnail}
                        alt={item.name}
                        fill
                        sizes="150px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item._id}`}
                        className="line-clamp-2 text-base font-bold text-foreground hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-muted">
                        by {item.sellerName}
                        {item.fileType ? ` • ${item.fileType}` : ""}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2">
                          {hasDiscount ? (
                            <>
                              <span className="text-lg font-bold text-foreground">
                                ${Number(item.discountPrice).toFixed(2)}
                              </span>
                              <span className="text-xs text-muted line-through">
                                ${Number(item.price).toFixed(2)}
                              </span>
                            </>
                          ) : (
                            <span className="text-lg font-bold text-foreground">
                              ${Number(item.price).toFixed(2)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(item._id)}
                          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-red-500/40 hover:text-red-600 dark:bg-background"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {/* Order Summary Card */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 space-y-4 rounded-2xl border border-border bg-background p-6 shadow-md dark:bg-surface">
                <h2 className="text-base font-bold text-foreground">
                  Order Summary
                </h2>

                <div className="space-y-2.5 border-t border-border pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted">Subtotal</span>
                    <span className="font-medium text-foreground">
                      ${subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Applicable Discount</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      {discount > 0 ? `-$${discount.toFixed(2)}` : "$0.00"}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-border pt-3">
                    <span className="font-bold text-foreground">Final Amount</span>
                    <span className="text-2xl font-bold text-foreground">
                      ${finalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                {session?.user ? (
                  <button
                    type="button"
                    onClick={() =>
                      setNotice(
                        "Payment gateway (Stripe / SSLCommerz) checkout will be connected in the next step."
                      )
                    }
                    className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <Link
                    href="/login?redirect=/cart"
                    className="block w-full rounded-xl bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Login to Checkout
                  </Link>
                )}

                <Link
                  href="/products"
                  className="block w-full rounded-xl border border-border bg-surface px-5 py-2.5 text-center text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-background"
                >
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
