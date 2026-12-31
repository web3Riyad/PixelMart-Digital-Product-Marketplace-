"use client";

import { FormEvent, useState } from "react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
  };

  return (
    <section className="filter-product-section py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
            Get In Touch
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Contact PixelMart
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">
            Have questions about purchasing an asset, seller applications, or
            platform support? Send us a message anytime.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-border bg-background p-6 dark:bg-surface">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Support Email
              </p>
              <a
                href="mailto:support@pixelmart.dev"
                className="mt-1 block text-base font-bold text-primary hover:underline"
              >
                support@pixelmart.dev
              </a>
            </div>

            <div className="rounded-2xl border border-border bg-background p-6 dark:bg-surface">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Location
              </p>
              <p className="mt-1 text-base font-bold text-foreground">
                Dhaka, Bangladesh
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-6 dark:bg-surface">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Support Hours
              </p>
              <p className="mt-1 text-sm text-muted">
                Sunday – Thursday, 9:00 AM – 6:00 PM (BST)
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8 lg:col-span-7 dark:bg-surface"
          >
            {submitted && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-600/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Thank you for reaching out! Our team will get back to you shortly.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-muted">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-muted">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted">
                Subject
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="How can we help?"
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary dark:bg-background"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Send Message
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
