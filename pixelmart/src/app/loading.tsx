export default function Loading() {
  return (
    <section
      aria-label="Loading page"
      className="flex min-h-[65vh] flex-col items-center justify-center gap-4 px-4"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
      <div className="text-center">
        <p className="text-sm font-semibold text-foreground">
          Loading PixelMart...
        </p>
        <p className="mt-0.5 text-xs text-muted">
          Fetching the latest digital assets for you
        </p>
      </div>
    </section>
  );
}
