"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  featured?: boolean;
  showSales?: boolean;
  index?: number;
}

export default function ProductCard({
  product,
  featured = false,
  showSales = false,
  index = 0,
}: ProductCardProps) {
  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price;

  const discountPercent = hasDiscount
    ? Math.round(((product.price - (product.discountPrice as number)) / product.price) * 100)
    : 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.06, 0.3), ease: "easeOut" }}
      whileHover={{ y: -4 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition-shadow hover:shadow-md dark:bg-surface"
    >
      {/* Consistent 4:3 Thumbnail */}
      <Link
        href={`/products/${product._id}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-surface dark:bg-background"
      >
        <Image
          src={product.thumbnail}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {featured && (
            <span className="featured-badge rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              Featured
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-full bg-[#330808] px-2.5 py-0.5 text-[11px] font-semibold text-white dark:bg-[#FB7185] dark:text-[#2A060F]">
              -{discountPercent}%
            </span>
          )}
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-semibold text-primary">
            {product.category}
          </span>
          <span
            className="flex shrink-0 items-center gap-1 font-medium text-foreground"
            aria-label={`Rated ${product.rating} out of 5`}
          >
            <svg
              className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            {Number(product.rating || 0).toFixed(1)}
          </span>
        </div>

        <Link href={`/products/${product._id}`} className="mt-2">
          <h3 className="line-clamp-2 min-h-[2.75rem] text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">
            by <span className="font-medium text-foreground/85">{product.sellerName}</span>
            {product.fileType ? ` • ${product.fileType}` : ""}
          </span>
          {showSales && (
            <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold text-primary dark:bg-background">
              {product.totalSales} sales
            </span>
          )}
        </p>

        {/* Price + Action Footer */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex items-baseline gap-2">
            {hasDiscount ? (
              <>
                <span className="text-lg font-bold text-foreground">
                  ${product.discountPrice}
                </span>
                <span className="text-xs text-muted line-through">
                  ${product.price}
                </span>
              </>
            ) : (
              <span className="text-lg font-bold text-foreground">
                ${product.price}
              </span>
            )}
          </div>

          <Link
            href={`/products/${product._id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            View Details
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
