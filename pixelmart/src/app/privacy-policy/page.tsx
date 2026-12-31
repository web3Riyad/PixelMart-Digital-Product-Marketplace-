export default function PrivacyPolicyPage() {
  return (
    <section className="filter-product-section py-14 sm:py-20">
      <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-background p-8 shadow-sm sm:p-12 dark:bg-surface">
        <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-muted">
          Effective for PixelMart Digital Product Marketplace
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted">
          <section>
            <h2 className="text-base font-bold text-foreground">
              1. Information We Collect
            </h2>
            <p className="mt-1.5">
              We collect your account details (name, email, profile photo, role,
              and optional contact bio/phone), seller store applications, order
              metadata, and product reviews when you use PixelMart.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              2. Payments &amp; Security
            </h2>
            <p className="mt-1.5">
              Payments are processed securely through Stripe. PixelMart never
              stores raw credit card numbers or sensitive payment credentials on
              its servers. Only verified transaction IDs and order amounts are
              saved for receipt and auditing purposes.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              3. Authentication &amp; Role Data
            </h2>
            <p className="mt-1.5">
              Authentication is managed via Better Auth with securely hashed
              credentials and session tokens. Your account role and status are
              enforced strictly on the server.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              4. AI Recommendations
            </h2>
            <p className="mt-1.5">
              When using the AI Product Finder, your search prompt and approved
              catalog metadata are sent through our backend to the Gemini API to
              suggest relevant products. Personal account credentials are never
              shared with AI services.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">
              5. Contact Regarding Privacy
            </h2>
            <p className="mt-1.5">
              Questions about this policy can be sent to{" "}
              <a
                href="mailto:support@pixelmart.dev"
                className="font-semibold text-primary hover:underline"
              >
                support@pixelmart.dev
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
