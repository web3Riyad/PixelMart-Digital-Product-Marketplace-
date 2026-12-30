import { Suspense } from "react";
import ProductDetailsClient from "@/components/ProductDetailsClient";

async function ProductDetailsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailsClient id={id} />;
}

export default function ProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-muted">
          Loading product details...
        </div>
      }
    >
      <ProductDetailsLoader params={params} />
    </Suspense>
  );
}
