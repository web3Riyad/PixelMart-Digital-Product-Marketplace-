import { ReactNode, Suspense } from "react";
import AdminDashboardShell from "@/components/AdminDashboardShell";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading admin console...
        </div>
      }
    >
      <AdminDashboardShell>{children}</AdminDashboardShell>
    </Suspense>
  );
}
