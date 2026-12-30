"use client";

import { motion } from "framer-motion";
import Link from "next/link";

const SELLER_PERKS = [
  "Keep 90% net earnings on every paid sale",
  "Dedicated Seller Dashboard with live analytics",
  "Admin-reviewed catalog builds buyer trust",
] as const;

export default function BecomeSellerSection() {
  return (
    <section
      aria-labelledby="become-seller-heading"
      className="bg-background py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="overflow-hidden rounded-3xl border border-white/10 bg-[#330808] px-6 py-12 text-white shadow-lg sm:px-12 sm:py-16 dark:border-[#43282F] dark:bg-[#24141A]"
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
                For Creators
              </span>
              <h2
                id="become-seller-heading"
                className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl"
              >
                Turn Your Digital Work Into Recurring Revenue
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#FFE4E6] sm:text-base">
                Apply to sell your website templates, UI kits, source code,
                graphics, e-books, and presentation decks on PixelMart.
              </p>

              <ul className="mt-6 space-y-2.5">
                {SELLER_PERKS.map((perk) => (
                  <li
                    key={perk}
                    className="flex items-center gap-2.5 text-sm text-[#FFE4E6]"
                  >
                    <svg
                      className="h-4 w-4 shrink-0 text-[#FCD34D] dark:text-[#FB7185]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      aria-hidden="true"
                    >
                      <path d="m5 12 5 5L20 7" />
                    </svg>
                    {perk}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <Link
                href="/become-seller"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#330808] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF1F2] dark:bg-[#FB7185] dark:text-[#2A060F] dark:hover:bg-[#FB7185]/90"
              >
                Apply as a Seller
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center justify-center rounded-xl border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
