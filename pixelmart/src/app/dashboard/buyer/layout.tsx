import { ReactNode, Suspense } from "react";
import BuyerDashboardShell from "@/components/BuyerDashboardShell";

export default function BuyerDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading buyer workspace...
        </div>
      }
    >
      <BuyerDashboardShell>{children}</BuyerDashboardShell>
    </Suspense>
  );
}
