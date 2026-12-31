"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Pagination from "@/components/Pagination";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface OrderItem {
  productId: string;
  productName: string;
  category: string;
  sellerName: string;
  quantity: number;
  paidPrice: number;
}

interface Order {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentGateway: string;
  transactionId: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function BuyerPurchasesPage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function loadOrders() {
      try {
        const res = await authFetch(
          `${API_URL}/api/buyer/purchases?email=${encodeURIComponent(email || "")}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
        if (active) setError("Could not load your orders.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [email]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          My Purchases
        </h2>
        <p className="mt-1 text-sm text-muted">
          View your completed orders, transaction IDs, and downloadable products.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-surface px-4 py-3 text-sm text-foreground">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Purchase Date</th>
                <th className="px-5 py-3.5 font-semibold">Purchased Products</th>
                <th className="px-5 py-3.5 font-semibold">Total</th>
                <th className="px-5 py-3.5 font-semibold">Payment</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    Loading your orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    You have not purchased any digital products yet.
                  </td>
                </tr>
              ) : (
                orders
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((order) => (
                  <tr key={order._id} className="transition-colors hover:bg-background/60">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-foreground">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      {order.items?.map((item) => (
                        <Link
                          key={item.productId}
                          href={`/products/${item.productId}`}
                          className="block max-w-[240px] truncate font-medium text-foreground hover:text-primary"
                        >
                          {item.productName}
                        </Link>
                      ))}
                    </td>
                    <td className="px-5 py-4 font-semibold text-foreground">
                      ${Number(order.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700 dark:text-emerald-400">
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium capitalize text-foreground">
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        currentPage={page}
        totalItems={orders.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-background p-6 shadow-xl dark:bg-surface">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">
                  Order {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-muted">
                  Purchased on {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="rounded-lg p-1 text-muted hover:text-foreground"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3.5 text-xs dark:bg-background">
                <div>
                  <p className="text-muted">Transaction ID</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {selectedOrder.transactionId}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Payment Gateway</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {selectedOrder.paymentGateway}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {selectedOrder.items?.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 dark:bg-background"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted">
                        by {item.sellerName} • Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-foreground">
                      ${Number(item.paidPrice).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 border-t border-border pt-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span>${Number(selectedOrder.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Discount</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    -${Number(selectedOrder.discount || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-sm font-bold text-foreground">
                  <span>Total Paid</span>
                  <span>${Number(selectedOrder.totalAmount).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
