"use client";
import { authFetch } from "@/lib/api-client";
import Pagination from "@/components/Pagination";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface UserRow {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "seller" | "buyer";
  accountStatus?: "active" | "blocked";
  createdAt?: string;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch(`${API_URL}/api/admin/users`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (active) setUsers(Array.isArray(data.users) ? data.users : []);
      } catch (err) {
        console.error("Failed to fetch users:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const updateUser = async (
    id: string,
    payload: { role?: string; accountStatus?: string }
  ) => {
    setFeedback(null);
    const res = await authFetch(`${API_URL}/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Failed to update user.");
      return;
    }
    setFeedback("User updated successfully.");
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          User Management ({users.length})
        </h2>
        <p className="mt-1 text-sm text-muted">
          Manage user roles and account status. The only active Admin account cannot be demoted or blocked.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Name</th>
                <th className="px-5 py-3.5 font-semibold">Email</th>
                <th className="px-5 py-3.5 font-semibold">Role</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Registered</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((u) => {
                  const status = u.accountStatus || "active";
                  return (
                    <tr key={u._id} className="hover:bg-background/60">
                      <td className="px-5 py-4 font-semibold text-foreground">{u.name}</td>
                      <td className="px-5 py-4 text-xs text-muted">{u.email}</td>
                      <td className="px-5 py-4">
                        <select
                          value={u.role}
                          onChange={(e) => updateUser(u._id, { role: e.target.value })}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold capitalize text-foreground"
                        >
                          <option value="buyer">buyer</option>
                          <option value="seller">seller</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            status === "blocked"
                              ? "bg-red-500/15 text-red-700 dark:text-rose-400"
                              : "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-muted">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateUser(u._id, {
                              accountStatus: status === "blocked" ? "active" : "blocked",
                            })
                          }
                          className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                        >
                          {status === "blocked" ? "Unblock" : "Block"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        currentPage={page}
        totalItems={users.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
