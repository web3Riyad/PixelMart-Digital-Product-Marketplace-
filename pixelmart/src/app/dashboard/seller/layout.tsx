import { ReactNode, Suspense } from "react";
import SellerDashboardShell from "@/components/SellerDashboardShell";

export default function SellerDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading seller studio...
        </div>
      }
    >
      <SellerDashboardShell>{children}</SellerDashboardShell>
    </Suspense>
  );
}
