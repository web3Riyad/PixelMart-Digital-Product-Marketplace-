"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <section className="filter-product-section flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-red-500/30 bg-background p-8 text-center shadow-lg sm:p-10 dark:bg-surface">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-rose-400">
          <svg
            className="h-7 w-7"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
        </span>

        <h1 className="mt-4 text-2xl font-bold text-foreground sm:text-3xl">
          Something Went Wrong
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          An unexpected error occurred while loading this page. Please try again
          or return to the homepage.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-background"
          >
            Go Home
          </Link>
        </div>
      </div>
    </section>
  );
}
