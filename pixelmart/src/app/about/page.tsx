import Link from "next/link";

const VALUES = [
  {
    title: "Curated Quality",
    description:
      "Every submitted product is reviewed by administrators before going live, ensuring clean structure, reliable files, and honest descriptions.",
  },
  {
    title: "Creator First",
    description:
      "Independent designers and developers retain 90% net earnings on every verified sale with real-time revenue reporting.",
  },
  {
    title: "Buyer Confidence",
    description:
      "Transparent specs, Stripe-verified checkout, instant access to digital assets, and reviews strictly from verified purchasers.",
  },
] as const;

export default function AboutPage() {
  return (
    <section className="filter-product-section py-14 sm:py-20">
      <div className="mx-auto max-w-5xl space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-background p-8 text-center shadow-sm sm:p-12 dark:bg-surface">
          <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
            About PixelMart
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Built for Independent Digital Creators &amp; Modern Teams
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            PixelMart is a multi-vendor digital marketplace where creators sell
            website templates, UI kits, source-code packages, graphics,
            illustrations, e-books, and presentation templates—while buyers
            discover production-ready assets faster with AI-assisted search.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {VALUES.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-border bg-background p-6 shadow-sm dark:bg-surface"
            >
              <h2 className="text-lg font-bold text-foreground">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {item.description}
              </p>
            </article>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border bg-background p-8 text-center dark:bg-surface">
          <Link
            href="/products"
            className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Explore Products
          </Link>
          <Link
            href="/become-seller"
            className="rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary dark:bg-background"
          >
            Become a Seller
          </Link>
        </div>
      </div>
    </section>
  );
}
