export default function TermsPage() {
  return (
    <section className="filter-product-section py-14 sm:py-20">
      <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-background p-8 shadow-sm sm:p-12 dark:bg-surface">
        <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs text-muted">
          Platform rules for Buyers, Sellers, and Visitors
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted">
          <section>
            <h2 className="text-base font-bold text-foreground">
              1. Accounts &amp; Roles
            </h2>
            <p className="mt-1.5">
              All new registrations begin as Buyer accounts. Buyers wishing to
              list digital products must submit a Seller Application subject to
              Administrator review and approval.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              2. Seller Listings &amp; Approval
            </h2>
            <p className="mt-1.5">
              Every newly submitted or substantially updated product enters
              Pending status until approved by an Administrator. Sellers may
              only list original or properly licensed digital assets.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              3. Revenue Split &amp; Commissions
            </h2>
            <p className="mt-1.5">
              PixelMart charges a flat 10% platform commission on verified paid
              sales. Approved Sellers retain 90% estimated net earnings reported
              inside their Seller Studio dashboard.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              4. Reviews &amp; Moderation
            </h2>
            <p className="mt-1.5">
              Only verified purchasers may submit one review per purchased
              product. Sellers may not review their own products. Administrators
              reserve the right to remove reviews that violate platform rules.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              5. Account Enforcement
            </h2>
            <p className="mt-1.5">
              Accounts found violating marketplace integrity, licensing terms,
              or payment policies may be blocked by Administrators until
              resolved.
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
