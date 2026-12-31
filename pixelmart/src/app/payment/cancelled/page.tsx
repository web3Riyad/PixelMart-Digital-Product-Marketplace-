import Link from "next/link";

export default function PaymentCancelledPage() {
  return (
    <section className="filter-product-section flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-background p-8 text-center shadow-lg dark:bg-surface">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </span>
        <h1 className="mt-4 text-2xl font-bold text-foreground">
          Payment Cancelled
        </h1>
        <p className="mt-2 text-sm text-muted">
          Your Stripe checkout session was cancelled and you were not charged.
          Your selected items are still safely waiting in your cart.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/cart"
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Back to Cart
          </Link>
          <Link
            href="/products"
            className="rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-foreground dark:bg-background"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </section>
  );
}
