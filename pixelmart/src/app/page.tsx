export default function Home() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
          Featured
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          PixelMart Digital Product Marketplace
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted sm:text-base">
          Theme and Navbar are configured. Build your Hero, Featured Products, and
          marketplace sections here.
        </p>
      </div>
    </section>
  );
}
