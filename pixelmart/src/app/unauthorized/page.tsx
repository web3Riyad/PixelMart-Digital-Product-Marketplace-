import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <section className="filter-product-section flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-background p-8 text-center shadow-lg sm:p-10 dark:bg-surface">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-rose-400">
          <svg
            className="h-7 w-7"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </span>

        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-primary">
          403 • Access Denied
        </p>
        <h1 className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">
          Unauthorized Access
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          You do not have permission to view this page with your current account
          role. Please sign in with an authorized account or return home.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Go Home
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-background"
          >
            Sign In
          </Link>
        </div>
      </div>
    </section>
  );
}
