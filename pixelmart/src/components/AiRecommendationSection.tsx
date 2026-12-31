"use client";

import { motion } from "framer-motion";
import { FormEvent, useState } from "react";
import type { Product } from "@/types/product";
import ProductCard from "./ProductCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const SAMPLE_PROMPTS = [
  "Next.js SaaS template under $50",
  "Figma UI kit for fintech app",
  "Express & MongoDB API starter",
  "Startup investor pitch deck",
];

interface AiRecommendationSectionProps {
  compact?: boolean;
}

export default function AiRecommendationSection({
  compact = false,
}: AiRecommendationSectionProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [reason, setReason] = useState<string | null>(null);
  const [source, setSource] = useState<"gemini" | "fallback" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runRecommend = async (inputText: string) => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const res = await fetch(`${API_URL}/api/ai/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, limit: compact ? 3 : 6 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to get AI recommendations.");
        return;
      }

      setProducts(Array.isArray(data.products) ? data.products : []);
      setReason(data.reason || null);
      setSource(data.source === "gemini" ? "gemini" : "fallback");
    } catch (err) {
      console.error("AI recommendation error:", err);
      setError("Could not reach the server. Make sure the API server is running on port 5000.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runRecommend(query);
  };

  const handleChipClick = (promptText: string) => {
    setQuery(promptText);
    runRecommend(promptText);
  };

  const handleClear = () => {
    setQuery("");
    setProducts([]);
    setReason(null);
    setSource(null);
    setError(null);
    setHasSearched(false);
  };

  const innerContent = (
    <div
      className={`rounded-3xl border border-border bg-surface shadow-sm ${
        compact ? "p-5 sm:p-6" : "p-6 sm:p-10"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="featured-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 3l1.9 5.8L20 10.7l-5.1 3.7L16.5 20 12 16.4 7.5 20l1.6-5.6L4 10.7l6.1-1.9L12 3z" />
            </svg>
            AI Product Finder
          </span>
          <h2
            className={`mt-3 font-bold tracking-tight text-foreground ${
              compact ? "text-xl" : "text-2xl sm:text-3xl"
            }`}
          >
            Describe What You&apos;re Building
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Tell our Gemini-powered assistant your stack, style, or budget and
            get curated recommendations from approved PixelMart assets.
          </p>
        </div>

        {(source || hasSearched) && (
          <div className="flex shrink-0 items-center gap-2">
            {source && (
              <span className="rounded-full border border-border bg-background px-3 py-1 text-[11px] font-semibold text-primary">
                {source === "gemini" ? "Powered by Gemini AI" : "Smart Catalog Match"}
              </span>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-500 hover:text-white dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500 dark:hover:text-white"
            >
              Clear Results
            </button>
          </div>
        )}
      </div>

      {/* Prompt Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex min-w-0 flex-1 items-center">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='e.g., "I need a Next.js SaaS template with dark mode under $50"'
            className="w-full rounded-xl border border-border bg-background py-3 pr-10 pl-4 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {(query || hasSearched) && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear AI search"
              className="absolute right-2.5 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="shrink-0 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Finding..." : "Ask AI"}
        </button>
      </form>

      {/* Starter Prompt Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted">Try:</span>
        {SAMPLE_PROMPTS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => handleChipClick(sample)}
            className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            {sample}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-rose-400">
          {error}
        </p>
      )}

      {/* Results */}
      {!loading && hasSearched && !error && (
        <div className="mt-6 space-y-5 border-t border-border pt-6">
          {reason && (
            <div className="rounded-xl border border-primary/25 bg-background px-4 py-3 text-sm text-foreground">
              <strong className="text-primary">AI Recommendation: </strong>
              {reason}
            </div>
          )}

          {products.length === 0 ? (
            <p className="text-sm text-muted">
              No matching products found. Try adjusting your prompt or budget.
            </p>
          ) : (
            <div
              className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                compact ? "lg:grid-cols-3" : "lg:grid-cols-3"
              }`}
            >
              {products.map((product, idx) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  index={idx}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (compact) {
    return <div className="mb-8">{innerContent}</div>;
  }

  return (
    <section
      aria-label="AI Product Recommendations"
      className="border-b border-border bg-background py-16 sm:py-20"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        {innerContent}
      </motion.div>
    </section>
  );
}
