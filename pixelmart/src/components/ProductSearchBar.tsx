"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

interface ProductSearchBarProps {
  initialQuery?: string;
  placeholder?: string;
  onSearch?: (query: string) => void;
  className?: string;
  variant?: "hero" | "surface";
}

export default function ProductSearchBar({
  initialQuery = "",
  placeholder = "Search templates, UI kits, source code, creators, or software...",
  onSearch,
  className = "",
  variant = "hero",
}: ProductSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = query.trim();

    if (onSearch) {
      onSearch(trimmed);
      return;
    }

    if (trimmed) {
      router.push(`/explore?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/explore");
    }
  };

  const isHero = variant === "hero";

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Search digital products"
      className={`flex w-full items-center gap-2 rounded-xl border p-1.5 shadow-sm transition-all focus-within:ring-2 ${
        isHero
          ? "border-white/20 bg-white text-[#1F1215] focus-within:ring-[#D97706]/60 dark:border-[#43282F] dark:bg-[#24141A] dark:text-[#FAF1F2] dark:focus-within:ring-[#FB7185]/50"
          : "border-border bg-surface text-foreground focus-within:ring-primary/40"
      } ${className}`}
    >
      <span
        className={`pl-3 ${
          isHero ? "text-[#6F5B60] dark:text-[#BCA5AA]" : "text-muted"
        }`}
        aria-hidden="true"
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </span>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label="Search by product name, creator, software, or digital asset type"
        className={`min-w-0 flex-1 bg-transparent py-2 text-sm outline-none sm:text-base ${
          isHero
            ? "placeholder:text-[#6F5B60]/80 dark:placeholder:text-[#BCA5AA]/75"
            : "placeholder:text-muted"
        }`}
      />

      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear search"
          className={`rounded-lg p-1.5 transition-colors ${
            isHero
              ? "text-[#6F5B60] hover:bg-black/5 dark:text-[#BCA5AA] dark:hover:bg-white/10"
              : "text-muted hover:bg-background"
          }`}
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}

      <button
        type="submit"
        className={`shrink-0 rounded-lg px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
          isHero
            ? "bg-[#330808] text-white dark:bg-[#FB7185] dark:text-[#2A060F]"
            : "bg-primary text-primary-foreground"
        }`}
      >
        Search
      </button>
    </form>
  );
}

