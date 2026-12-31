import Link from "next/link";

export default function NotFound() {
  return (
    <section className="filter-product-section flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-background p-8 text-center shadow-lg sm:p-10 dark:bg-surface">
        <p className="text-6xl font-bold tracking-tight text-primary">404</p>
        <h1 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The page or digital product you are looking for does not exist or may
          have been moved.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Back to Home
          </Link>
          <Link
            href="/products"
            className="rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-background"
          >
            Explore Products
          </Link>
        </div>
      </div>
    </section>
  );
}
