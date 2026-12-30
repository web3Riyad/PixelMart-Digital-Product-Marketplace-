import { Suspense } from "react";
import ExploreProductsClient from "@/components/ExploreProductsClient";

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-muted">
          Loading products...
        </div>
      }
    >
      <ExploreProductsClient />
    </Suspense>
  );
}
