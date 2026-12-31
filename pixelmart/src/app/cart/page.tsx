"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface CartItem {
  _id: string;
  name: string;
  price: number;
  discountPrice: number | null;
  thumbnail: string;
  sellerName: string;
  fileType: string;
}

function readCart(cartKey: string | null): CartItem[] {
  if (!cartKey) return [];
  try {
    const raw = window.localStorage.getItem(cartKey);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function CartPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const userEmail = session?.user?.email?.toLowerCase() || "";
  const cartKey = userEmail ? `pixelmart-cart:${userEmail}` : null;

  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/login?redirect=/cart");
    }
  }, [isPending, session?.user, router]);

  useEffect(() => {
    if (!cartKey) return;
    const sync = () => {
      const nextItems = readCart(cartKey);
      setItems(nextItems);
      setSelectedIds((prev) => {
        if (prev.length === 0) return nextItems.map((i) => i._id);
        const validIds = new Set(nextItems.map((i) => i._id));
        const kept = prev.filter((id) => validIds.has(id));
        return kept.length > 0 ? kept : nextItems.map((i) => i._id);
      });
      setLoaded(true);
    };
    const id = window.setTimeout(sync, 0);
    window.addEventListener("pixelmart-cart-updated", sync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pixelmart-cart-updated", sync);
    };
  }, [cartKey]);

  const updateCart = (next: CartItem[]) => {
    if (!cartKey) return;
    setItems(next);
    setSelectedIds((prev) => prev.filter((id) => next.some((item) => item._id === id)));
    try {
      window.localStorage.setItem(cartKey, JSON.stringify(next));
      window.dispatchEvent(new Event("pixelmart-cart-updated"));
    } catch {
      // ignore storage errors
    }
  };

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : items.map((i) => i._id));
  };

  const handleRemove = (id: string) => {
    updateCart(items.filter((item) => item._id !== id));
  };

  const handleClear = () => {
    updateCart([]);
  };

  const selectedItems = items.filter((item) => selectedIds.includes(item._id));

  const subtotal = selectedItems.reduce(
    (sum, item) => sum + Number(item.price || 0),
    0
  );
  const finalAmount = selectedItems.reduce(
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

  const handleCheckout = async () => {
    if (!session?.user?.email || selectedItems.length === 0) return;
    setCheckingOut(true);
    setNotice(null);
    try {
      const res = await authFetch(`${API_URL}/api/payments/create-checkout-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: selectedItems.map((item) => item._id),
          buyerId: session.user.id,
          buyerName: session.user.name,
          buyerEmail: session.user.email,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setNotice(data.error || "Could not start Stripe checkout.");
        return;
      }
      window.location.assign(data.url);
    } catch (err) {
      console.error("Checkout error:", err);
      setNotice("Could not connect to the payment server.");
    } finally {
      setCheckingOut(false);
    }
  };

  if (isPending || !session?.user) {
    return (
      <section className="filter-product-section flex min-h-[70vh] items-center justify-center">
        <p className="text-sm text-muted">Checking your session...</p>
      </section>
    );
  }

  return (
    <section className="filter-product-section min-h-[70vh] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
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
              {/* Toolbar: Clear Cart (left) + Select All checkbox aligned with item checkboxes (right) */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background px-4 py-3 dark:bg-surface">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500 hover:text-white dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500 dark:hover:text-white"
                >
                  Clear Cart
                </button>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
                  <span>
                    Select All ({selectedItems.length}/{items.length})
                  </span>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
                  />
                </label>
              </div>

              {items.map((item, idx) => {
                const isSelected = selectedIds.includes(item._id);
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
                    className={`flex flex-col gap-4 rounded-2xl border bg-background p-4 shadow-sm transition-colors sm:flex-row sm:items-center dark:bg-surface ${
                      isSelected ? "border-primary/50" : "border-border opacity-75"
                    }`}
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

                      <div className="mt-3 flex items-baseline gap-2">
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
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-center sm:justify-center sm:gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted">
                        <span className="sm:hidden">Select</span>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleItem(item._id)}
                          aria-label={`Select ${item.name} for checkout`}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-primary"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemove(item._id)}
                        className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-red-500/40 hover:text-red-600 dark:bg-background"
                      >
                        Remove
                      </button>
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
                    <span className="text-muted">Selected Items</span>
                    <span className="font-medium text-foreground">
                      {selectedItems.length}
                    </span>
                  </div>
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
                    disabled={selectedItems.length === 0 || checkingOut}
                    onClick={handleCheckout}
                    className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {checkingOut
                      ? "Redirecting to Stripe..."
                      : `Proceed to Checkout (${selectedItems.length})`}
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
