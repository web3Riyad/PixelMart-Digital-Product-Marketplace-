"use client";
import { authFetch } from "@/lib/api-client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface SellerApp {
  _id: string;
  userName: string;
  userEmail: string;
  storeName: string;
  storeDescription: string;
  primaryCategory?: string;
  portfolioUrl?: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string | null;
  createdAt: string;
}

export default function AdminSellerApplicationsPage() {
  const [applications, setApplications] = useState<SellerApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/seller-applications`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setApplications(Array.isArray(data.applications) ? data.applications : []);
      } catch (err) {
        console.error("Failed to fetch applications:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleAction = async (
    id: string,
    action: "approve" | "reject",
    rejectionReason?: string
  ) => {
    setFeedback(null);
    const res = await authFetch(`${API_URL}/api/admin/seller-applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, rejectionReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Action failed.");
      return;
    }
    setRejectingId(null);
    setReason("");
    setFeedback(
      action === "approve"
        ? "Application approved! User role automatically upgraded to Seller."
        : "Application rejected with feedback."
    );
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Seller Applications ({applications.length})
        </h2>
        <p className="mt-1 text-sm text-muted">
          Review incoming creator applications. Approving automatically promotes the Buyer to Seller.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Loading applications...</p>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
          No seller applications submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <article key={app._id} className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      app.status === "approved"
                        ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400"
                        : app.status === "rejected"
                          ? "bg-red-500/15 text-red-700 dark:text-rose-400"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {app.status}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-foreground">{app.storeName}</h3>
                  <p className="text-xs text-muted">
                    {app.userName} ({app.userEmail})
                    {app.primaryCategory ? ` • ${app.primaryCategory}` : ""}
                  </p>
                </div>

                {app.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction(app._id, "approve")}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingId(app._id);
                        setReason("");
                      }}
                      className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-600 dark:text-rose-400"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm text-muted">{app.storeDescription}</p>
              {app.portfolioUrl && (
                <a
                  href={app.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
                >
                  Portfolio: {app.portfolioUrl}
                </a>
              )}

              {rejectingId === app._id && (
                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Enter rejection reason..."
                    className="flex-1 rounded-xl border border-border bg-background px-4 py-2 text-sm text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => handleAction(app._id, "reject", reason)}
                    className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Confirm Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectingId(null)}
                    className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
