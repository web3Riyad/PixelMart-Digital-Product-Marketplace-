"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ProductSearchBar from "./ProductSearchBar";

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  category: string;
  title: string;
  subtitle: string;
  searchQuery: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "templates",
    image: "/images/hero-templates.jpg",
    alt: "Laptop and tablet displaying a PixelMart e-commerce website template and design system",
    category: "Website Templates & Code",
    title: "Production-Ready Storefronts & Web Templates",
    subtitle: "Next.js, React, and Tailwind templates with clean architecture.",
    searchQuery: "Website Templates",
  },
  {
    id: "uikits",
    image: "/images/hero-uikit.jpg",
    alt: "Isometric view of mobile UI kit screens, modular components, and color palette swatches",
    category: "UI Kits & Design Systems",
    title: "Modular Figma Kits, Graphics & Presentations",
    subtitle: "Organized components, typography scales, and vector assets.",
    searchQuery: "UI Kits",
  },
];

const ASSET_CATEGORIES = [
  "Website Templates",
  "UI Kits",
  "Source Code",
  "Graphics",
  "E-Books",
  "Presentations",
];

export default function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const currentSlide = HERO_SLIDES[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section className="border-b border-white/10 bg-[#330808] text-white dark:border-[#43282F] dark:bg-[#150C0E]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Marketplace Intro, Search & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 p-1 pr-3.5">
              <span className="featured-badge rounded-full px-3 py-0.5 text-xs font-semibold text-white">
                Featured
              </span>
              <span className="text-xs font-medium text-[#FFE4E6]">
                Multi-Vendor Digital Marketplace
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.15]">
              Discover &amp; Download Curated Digital Products
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#FFE4E6] sm:text-lg">
              Explore website templates, UI kits, source-code packages,
              graphics, e-books, and presentation templates created by
              independent designers and developers.
            </p>

            {/* Reusable Search Bar */}
            <div className="mt-7 max-w-xl">
              <ProductSearchBar variant="hero" />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#FFE4E6]/75">
                  Browse:
                </span>
                {ASSET_CATEGORIES.map((category) => (
                  <Link
                    key={category}
                    href={`/products?search=${encodeURIComponent(category)}`}
                    className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#FFE4E6] transition-colors hover:border-white/30 hover:bg-white/15 hover:text-white"
                  >
                    {category}
                  </Link>
                ))}
              </div>
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#330808] shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFF1F2] dark:bg-[#FB7185] dark:text-[#2A060F] dark:hover:bg-[#FB7185]/90"
              >
                Explore Products
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>

              <Link
                href="/become-seller"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Become a Seller
              </Link>
            </div>
          </motion.div>

          {/* Right Column: Editorial Image Showcase Carousel */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#260606] shadow-2xl dark:border-[#43282F] dark:bg-[#24141A]">
              {/* Image Viewport */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#1F1215]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide.id}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={currentSlide.image}
                      alt={currentSlide.alt}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Prev / Next Controls */}
                <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between pointer-events-none">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous showcase image"
                    className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next showcase image"
                    className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Clean Caption & Slide Switcher Footer */}
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#FCD34D] dark:text-[#FB7185]">
                    {currentSlide.category}
                  </p>
                  <h2 className="mt-0.5 truncate text-base font-semibold text-white">
                    {currentSlide.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#FFE4E6]/80">
                    {currentSlide.subtitle}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {/* Slide Dots */}
                  <div className="flex items-center gap-1.5">
                    {HERO_SLIDES.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`View ${slide.category}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === activeIndex
                            ? "w-6 bg-white dark:bg-[#FB7185]"
                            : "w-2 bg-white/35 hover:bg-white/60"
                        }`}
                      />
                    ))}
                  </div>

                  <Link
                    href={`/explore?search=${encodeURIComponent(currentSlide.searchQuery)}`}
                    className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    View Assets
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

