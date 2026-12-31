"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface VerifiedOrder {
  orderNumber: string;
  transactionId: string;
  buyerEmail: string;
  totalAmount: number;
  discount: number;
  subtotal: number;
  items: Array<{ productId: string; productName: string; paidPrice: number }>;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [order, setOrder] = useState<VerifiedOrder | null>(null);
  const [loading, setLoading] = useState(Boolean(sessionId));
  const [error, setError] = useState<string | null>(
    sessionId ? null : "Missing Stripe session ID."
  );

  useEffect(() => {
    if (!sessionId) return;
    let active = true;

    async function verify() {
      try {
        const res = await fetch(`${API_URL}/api/payments/verify-session`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data.verified || !data.order) {
          setError(data.error || "Payment verification failed.");
          return;
        }

        const verifiedOrder: VerifiedOrder = data.order;
        setOrder(verifiedOrder);

        // Remove purchased items from the buyer's individual cart
        if (verifiedOrder.buyerEmail) {
          const cartKey = `pixelmart-cart:${verifiedOrder.buyerEmail.toLowerCase()}`;
          try {
            const raw = window.localStorage.getItem(cartKey);
            const current: Array<{ _id: string }> = raw ? JSON.parse(raw) : [];
            const boughtIds = new Set(
              verifiedOrder.items.map((item) => item.productId)
            );
            const remaining = current.filter((c) => !boughtIds.has(c._id));
            window.localStorage.setItem(cartKey, JSON.stringify(remaining));
            window.dispatchEvent(new Event("pixelmart-cart-updated"));
          } catch {
            // ignore storage errors
          }
        }
      } catch (err) {
        console.error("Verification error:", err);
        if (active) setError("Could not reach the server to verify payment.");
      } finally {
        if (active) setLoading(false);
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <section className="filter-product-section flex min-h-[70vh] items-center justify-center px-4">
        <div className="rounded-2xl border border-border bg-background p-8 text-center shadow-sm dark:bg-surface">
          <p className="text-sm font-medium text-muted">
            Verifying your Stripe payment securely...
          </p>
        </div>
      </section>
    );
  }

  if (error || !order) {
    return (
      <section className="filter-product-section flex min-h-[70vh] items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg rounded-2xl border border-red-500/30 bg-background p-8 text-center shadow-md dark:bg-surface">
          <h1 className="text-2xl font-bold text-foreground">
            Payment Verification Failed
          </h1>
          <p className="mt-2 text-sm text-muted">
            {error || "We could not confirm this payment."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/cart"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Return to Cart
            </Link>
            <Link
              href="/products"
              className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-foreground dark:bg-background"
            >
              Browse Products
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="filter-product-section flex min-h-[75vh] items-center justify-center px-4 py-14">
      <div className="w-full max-w-xl rounded-3xl border border-border bg-background p-8 shadow-xl dark:bg-surface">
        <div className="text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-600 dark:text-emerald-400">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m5 12 5 5L20 7" />
            </svg>
          </span>
          <h1 className="mt-4 text-2xl font-bold text-foreground sm:text-3xl">
            Payment Successful!
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Thank you for your purchase. Your digital assets are now unlocked.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4 text-xs dark:bg-background">
          <div>
            <p className="text-muted">Order Number</p>
            <p className="mt-0.5 font-mono font-bold text-foreground">
              {order.orderNumber}
            </p>
          </div>
          <div>
            <p className="text-muted">Transaction ID</p>
            <p className="mt-0.5 truncate font-mono font-bold text-foreground">
              {order.transactionId}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {order.items.map((item) => (
            <div
              key={item.productId}
              className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-2.5 text-sm dark:bg-background"
            >
              <span className="truncate font-medium text-foreground">
                {item.productName}
              </span>
              <span className="font-semibold text-foreground">
                ${Number(item.paidPrice).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="font-bold text-foreground">Total Paid</span>
          <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
            ${Number(order.totalAmount).toFixed(2)}
          </span>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard/buyer/purchases"
            className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            View My Purchases
          </Link>
          <Link
            href="/products"
            className="rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-foreground dark:bg-background"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center text-sm text-muted">
          Loading payment status...
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
