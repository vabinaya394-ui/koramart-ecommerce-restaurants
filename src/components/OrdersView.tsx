import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Printer, Search } from 'lucide-react';
import { auth } from '../lib/firebase.ts';
import type { Order } from '../types.ts';
import { formatDateTime, formatINR, statusBadgeClasses } from '../utils/format.ts';

interface OrdersViewProps {
  recentOrders: Order[];
}

const TRACK_STEPS = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
] as const;

function getStepIndex(status: string): number {
  const idx = TRACK_STEPS.indexOf(status as (typeof TRACK_STEPS)[number]);
  return idx >= 0 ? idx : 0;
}

export function OrdersView({ recentOrders }: OrdersViewProps) {
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>(recentOrders);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const fetchOrders = useCallback(async (orderQuery?: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (orderQuery && orderQuery.trim()) {
        const val = orderQuery.trim();
        if (/^km-/i.test(val)) {
          params.set('orderNumber', val);
        } else {
          params.set('phone', val);
        }
      }

      const headers: Record<string, string> = {};
      if (auth.currentUser) {
        try {
          const token = await auth.currentUser.getIdToken();
          headers['Authorization'] = `Bearer ${token}`;
        } catch {
          // guest lookup
        }
      }

      if (!params.toString() && !headers['Authorization']) {
        setOrders(recentOrders);
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/orders/lookup?${params.toString()}`, { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load orders.');
      const fetched = (data.orders ?? []) as Order[];
      if (orderQuery && orderQuery.trim()) {
        setOrders(fetched);
        setHasSearched(true);
      } else {
        const seen = new Set(fetched.map((o) => o.id));
        const merged = [...fetched, ...recentOrders.filter((r) => !seen.has(r.id))];
        setOrders(merged);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch orders.');
    } finally {
      setLoading(false);
    }
  }, [recentOrders]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    fetchOrders(query);
  };

  return (
    <section className="max-w-[1000px] mx-auto px-6 py-10 sm:py-14">
      <div className="mb-8 print:hidden">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#172337] dark:text-[#f1f5f9]">
          Track your orders
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[#64748b] dark:text-[#94a3b8] max-w-xl">
          Enter your order number (for example, KM-1042-48) or phone number to view live
          fulfillment progress and printable Cash on Delivery receipts.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-8 print:hidden">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order number (KM-...) or phone number"
            className="w-full h-11 pl-10 pr-4 bg-white dark:bg-[#111827] rounded-lg border border-[#e3e7ee] dark:border-[#1e293b] text-sm focus:border-[#2874f0] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-11 px-6 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Find order
        </button>
        {hasSearched && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setHasSearched(false);
              fetchOrders('');
            }}
            className="h-11 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] bg-white dark:bg-[#111827] text-sm font-semibold text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f8fafc] dark:hover:bg-[#1e293b] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset
          </button>
        )}
      </form>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-[#fef2f2] dark:bg-[#450a0a] border border-[#fecaca] dark:border-[#991b1b] text-sm text-[#991b1b] dark:text-[#fca5a5]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] p-12 text-center">
          <p className="text-base font-bold text-[#172337] dark:text-[#f1f5f9]">
            {hasSearched ? 'No matching orders found' : 'No orders yet'}
          </p>
          <p className="mt-1.5 text-sm text-[#64748b] dark:text-[#94a3b8]">
            {hasSearched
              ? 'Double-check your order ID or phone number and try again.'
              : 'Orders placed from your bag will appear here with a live fulfillment tracker.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const isCancelled = order.status === 'Cancelled';
            const activeIdx = getStepIndex(order.status);

            return (
              <article
                key={order.id}
                className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] overflow-hidden shadow-[0_1px_2px_rgba(12,27,58,0.04)]"
              >
                <div className="p-5 sm:p-6 border-b border-[#e3e7ee] dark:border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-mono text-base font-semibold text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                        {order.orderNumber}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 text-xs font-semibold rounded-md border ${statusBadgeClasses(
                          order.status,
                        )}`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-1 tabular-nums">
                      {formatDateTime(order.createdAt)} · Cash on Delivery · {order.customerName}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-[#64748b] dark:text-[#94a3b8]">Total Payable</p>
                      <p className="text-xl font-extrabold text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                        {formatINR(order.totalAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="print:hidden h-9 px-3 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f8fafc] dark:hover:bg-[#1e293b] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Receipt
                    </button>
                  </div>
                </div>

                {/* Real Fulfillment Progress Timeline */}
                {!isCancelled && (
                  <div className="px-5 sm:px-6 py-5 bg-[#f8fafc] dark:bg-[#0b1120]/60 border-b border-[#e3e7ee] dark:border-[#1e293b]">
                    <div className="grid grid-cols-5 gap-2">
                      {TRACK_STEPS.map((label, idx) => {
                        const completed = idx < activeIdx;
                        const current = idx === activeIdx;
                        return (
                          <div key={label} className="flex flex-col items-center text-center relative">
                            {idx > 0 && (
                              <div
                                className={`hidden sm:block absolute top-3.5 -left-1/2 w-full h-0.5 ${
                                  idx <= activeIdx
                                    ? 'bg-[#16803c]'
                                    : 'bg-[#e3e7ee] dark:bg-[#1e293b]'
                                }`}
                              />
                            )}
                            <div
                              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-colors ${
                                completed || current
                                  ? 'bg-[#16803c] border-[#16803c] text-white'
                                  : 'bg-white dark:bg-[#111827] border-[#cbd5e1] dark:border-[#334155] text-[#64748b]'
                              }`}
                            >
                              {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                            </div>
                            <span
                              className={`mt-2 text-[11px] leading-tight ${
                                current
                                  ? 'font-bold text-[#172337] dark:text-[#f1f5f9]'
                                  : completed
                                    ? 'font-medium text-[#16803c] dark:text-[#4ade80]'
                                    : 'text-[#64748b] dark:text-[#94a3b8]'
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-7 space-y-2.5">
                    <p className="text-xs font-semibold text-[#64748b] dark:text-[#94a3b8]">
                      Order items
                    </p>
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
                        <div className="text-[#172337] dark:text-[#f1f5f9]">
                          <span className="tabular-nums font-bold">{item.quantity} ×</span>{' '}
                          <span>{item.name}</span>
                          {item.restaurantName ? (
                            <span className="text-xs text-[#fc8019] font-medium">
                              {' '}
                              · {item.restaurantName}
                            </span>
                          ) : null}
                        </div>
                        <span className="tabular-nums text-[#475569] dark:text-[#cbd5e1] shrink-0">
                          {formatINR(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#e3e7ee] dark:border-[#1e293b] flex justify-between text-xs text-[#64748b] dark:text-[#94a3b8]">
                      <span>Delivery fee</span>
                      <span className="tabular-nums">
                        {order.deliveryFee === 0 ? 'Free' : formatINR(order.deliveryFee)}
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-5 md:border-l md:border-[#e3e7ee] dark:md:border-[#1e293b] md:pl-6 text-sm">
                    <p className="text-xs font-semibold text-[#64748b] dark:text-[#94a3b8] mb-1.5">
                      Delivery details
                    </p>
                    <p className="text-[#172337] dark:text-[#f1f5f9] leading-snug">
                      {order.shippingAddress}
                    </p>
                    <p className="text-[#475569] dark:text-[#cbd5e1]">
                      {order.city} — {order.postalCode}
                    </p>
                    <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-2 tabular-nums">
                      Phone: {order.customerPhone}
                    </p>
                    {order.notes && (
                      <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-1">
                        Note: {order.notes}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
