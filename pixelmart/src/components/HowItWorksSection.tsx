"use client";

import { motion } from "framer-motion";

const STEPS = [
  {
    step: "01",
    title: "Discover & Preview",
    description:
      "Search and filter approved templates, UI kits, source code, and graphics by category, price, rating, or file format.",
  },
  {
    step: "02",
    title: "Purchase Securely",
    description:
      "Sign in to add products to your cart, review the order summary, and complete checkout with server-verified payments.",
  },
  {
    step: "03",
    title: "Download & Review",
    description:
      "Instantly access your digital files from your Buyer Dashboard and share verified feedback to help fellow creators.",
  },
] as const;

export default function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="border-b border-border bg-background py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <span className="inline-block rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-primary">
            Simple Process
          </span>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            How PixelMart Works
          </h2>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Go from browsing creative assets to downloading production-ready
            files in three quick steps.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((item, index) => (
            <motion.article
              key={item.step}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.35,
                delay: index * 0.08,
                ease: "easeOut",
              }}
              className="relative flex h-full flex-col rounded-2xl border border-border bg-surface p-7"
            >
              <span className="featured-badge inline-flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-5 text-lg font-bold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {item.description}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
