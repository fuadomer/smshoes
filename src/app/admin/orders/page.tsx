"use client";

import {
  getOrders,
  updateOrderStatus,
  verifyOrderPayment,
} from "@/lib/services/orders";
import { buildWhatsAppUrl, formatPrice } from "@/lib/utils";
import type { Order, OrderStatus, PaymentMethod } from "@/types";
import {
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MessageCircle,
  Package,
  Printer,
  RefreshCw,
  ShoppingBag,
  Truck,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const STATUS_TABS: { label: string; value: "all" | OrderStatus }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
];

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  ebirr: "E-birr",
  kaafi: "Kaafi",
  cbe: "CBE",
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-sky-200 bg-sky-50 text-sky-800",
  shipped: "border-indigo-200 bg-indigo-50 text-indigo-800",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-800",
  cancelled: "border-rose-200 bg-rose-50 text-rose-800",
};

const WHATSAPP_TEMPLATES = [
  {
    id: "confirmed",
    label: "Order Confirmed & Preparing Delivery",
    buildMessage: (order: Order) =>
      `Hello ${order.customerName}, this is SM SHOES! Your order #${order.orderNumber} (${formatPrice(order.total, "ETB")}) is *Confirmed* and we are preparing it for delivery to ${order.city}.`,
  },
  {
    id: "shipped",
    label: "Driver Dispatched / Out for Delivery",
    buildMessage: (order: Order) =>
      `Hello ${order.customerName}, great news from SM SHOES! Your order #${order.orderNumber} has been *Dispatched* and is on the way to ${order.address || order.city}. Total: ${formatPrice(order.total, "ETB")}.`,
  },
  {
    id: "delivered",
    label: "Delivered - Thank You for Shopping with SM SHOES",
    buildMessage: (order: Order) =>
      `Hello ${order.customerName}, your SM SHOES order #${order.orderNumber} has been *Delivered*. Thank you for shopping with SM SHOES — we hope you love your luxury pair!`,
  },
] as const;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | OrderStatus>("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState<"all" | PaymentMethod>(
    "all"
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [justVerifiedId, setJustVerifiedId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<string>("confirmed");
  const [toast, setToast] = useState("");

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }

  async function loadOrders() {
    setLoading(true);
    try {
      const list = await getOrders();
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("status");
    if (
      param === "pending" ||
      param === "confirmed" ||
      param === "shipped" ||
      param === "delivered" ||
      param === "cancelled"
    ) {
      setActiveTab(param);
    }
    void loadOrders();
  }, []);

  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === "pending").length;
    const shipped = orders.filter((o) => o.status === "shipped").length;
    const revenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.total, 0);
    return { total, pending, shipped, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = activeTab === "all" || order.status === activeTab;
      const matchesCity =
        cityFilter === "all" ||
        order.city.toLowerCase().includes(cityFilter.toLowerCase());
      const matchesPayment =
        paymentFilter === "all" || order.paymentMethod === paymentFilter;
      return matchesStatus && matchesCity && matchesPayment;
    });
  }, [orders, activeTab, cityFilter, paymentFilter]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: nextStatus } : order
        )
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, status: nextStatus } : prev
        );
      }
      showToast(`Order status updated to ${nextStatus}.`);
    } catch {
      showToast("Failed to update order status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleVerifyPayment(order: Order) {
    if (order.isPaid || updatingId === order.id) return;

    const optimisticPaidAt = new Date().toISOString();
    const previousState = {
      isPaid: order.isPaid,
      status: order.status,
      paidAt: order.paidAt,
    };

    // Instant optimistic state transition with micro-animation
    setUpdatingId(order.id);
    setJustVerifiedId(order.id);
    setOrders((prev) =>
      prev.map((item) =>
        item.id === order.id
          ? {
              ...item,
              isPaid: true,
              status: "confirmed",
              paidAt: optimisticPaidAt,
            }
          : item
      )
    );
    if (selectedOrder?.id === order.id) {
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              isPaid: true,
              status: "confirmed",
              paidAt: optimisticPaidAt,
            }
          : prev
      );
    }

    try {
      const paidAt = await verifyOrderPayment(order.id);
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? { ...item, isPaid: true, status: "confirmed", paidAt }
            : item
        )
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, isPaid: true, status: "confirmed", paidAt } : prev
        );
      }
      showToast(
        `Payment verified for #${order.orderNumber} • Paid (${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod})`
      );
      window.setTimeout(() => {
        setJustVerifiedId((curr) => (curr === order.id ? null : curr));
      }, 1400);
    } catch {
      // Roll back optimistic state if Firestore write fails
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, ...previousState } : item
        )
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, ...previousState } : prev
        );
      }
      setJustVerifiedId(null);
      showToast("Failed to verify payment. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  }

  function handleSendTemplate(order: Order) {
    const template =
      WHATSAPP_TEMPLATES.find((t) => t.id === selectedTemplateId) ??
      WHATSAPP_TEMPLATES[0];
    const itemsSummary = order.items
      .map(
        (i) =>
          `• ${i.productName} (Size ${i.size}, ${i.color}) x${i.quantity} — ${formatPrice(i.unitPrice * i.quantity, "ETB")}`
      )
      .join("\n");
    const fullMessage = `${template.buildMessage(order)}\n\n*Order Summary:*\n${itemsSummary}\nTotal: ${formatPrice(order.total, "ETB")}`;
    const url = buildWhatsAppUrl(order.customerPhone, fullMessage);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 14mm;
          }
          body * {
            visibility: hidden !important;
          }
          #sm-invoice-print,
          #sm-invoice-print * {
            visibility: visible !important;
          }
          #sm-invoice-print {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: none !important;
            max-height: none !important;
            overflow: visible !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}</style>
      {toast ? (
        <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0C] px-4 py-3 text-xs font-semibold text-[#FAF9F6] shadow-xl print:hidden">
          <CheckCircle2 size={16} className="text-[#D4AF37]" />
          {toast}
        </div>
      ) : null}

      {/* Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center print:hidden">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Commerce &amp; Fulfillment
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0A0A0C] sm:text-4xl">
            Live Orders &amp; Customer Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track deliveries across Jigjiga, Dire Dawa, and Hargeisa, print
            invoices, and send WhatsApp updates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#D4AF37]"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh Orders
        </button>
      </section>

      {/* Orders Stats Bar */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
        {[
          {
            label: "Total Orders",
            value: String(stats.total),
            icon: ShoppingBag,
            badge: "bg-[#E56B91] text-white",
          },
          {
            label: "Pending Confirmation",
            value: String(stats.pending),
            icon: Clock,
            badge: "bg-amber-400 text-[#0A0A0C]",
          },
          {
            label: "Shipped / In-Transit",
            value: String(stats.shipped),
            icon: Truck,
            badge: "bg-indigo-500 text-white",
          },
          {
            label: "Total Revenue (ETB)",
            value: formatPrice(stats.revenue, "ETB"),
            icon: Wallet,
            badge: "bg-[#0A0A0C] text-[#D4AF37]",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.label}
              className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${stat.badge}`}
              >
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className="truncate text-2xl font-semibold text-[#0A0A0C]">
                  {stat.value}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Status Tabs + City & Payment Filters */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center print:hidden">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.value === "all"
                ? orders.length
                : orders.filter((o) => o.status === tab.value).length;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  activeTab === tab.value
                    ? "bg-[#0A0A0C] text-[#D4AF37]"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    activeTab === tab.value
                      ? "bg-[#D4AF37]/20 text-[#F5E6B3]"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#D4AF37]"
          >
            <option value="all">All Cities</option>
            <option value="Jigjiga">Jigjiga</option>
            <option value="Dire Dawa">Dire Dawa</option>
            <option value="Hargeisa">Hargeisa</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(e.target.value as "all" | PaymentMethod)
            }
            aria-label="Filter by payment method"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#D4AF37]"
          >
            <option value="all">All Payments</option>
            <option value="cash">Cash</option>
            <option value="ebirr">E-birr</option>
            <option value="kaafi">Kaafi</option>
            <option value="cbe">CBE</option>
          </select>
        </div>
      </section>

      {/* Orders List */}
      {loading ? (
        <div className="grid place-items-center rounded-2xl border border-slate-200/80 bg-white p-16 print:hidden">
          <Loader2 size={28} className="animate-spin text-[#D4AF37]" />
          <p className="mt-3 text-sm text-slate-500">Loading orders...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-14 text-center print:hidden">
          <Package size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 font-display text-2xl text-[#0A0A0C]">
            No orders match your filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            New storefront orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs print:hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Order #</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Delivery City</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const itemCount = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );
                  const dateLabel = order.createdAt
                    ? new Date(order.createdAt).toLocaleDateString()
                    : "—";
                  const whatsappUrl = buildWhatsAppUrl(
                    order.customerPhone,
                    `Hello ${order.customerName}, this is SM SHOES regarding your order #${order.orderNumber}.`
                  );

                  return (
                    <tr
                      key={order.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-[#0A0A0C]">
                          {order.orderNumber}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {dateLabel}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0A0A0C]">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.customerPhone}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-700">
                          {order.city || "Jigjiga"}
                        </p>
                        {order.address ? (
                          <p className="max-w-[160px] truncate text-xs text-slate-400">
                            {order.address}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-5 py-4 text-xs font-medium text-slate-700">
                        {itemCount} {itemCount === 1 ? "pair" : "pairs"}
                      </td>

                      <td className="px-5 py-4 font-semibold text-[#0A0A0C]">
                        {formatPrice(order.total, "ETB")}
                      </td>

                      <td className="px-5 py-3.5">
                        {order.isPaid ? (
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 transition-all duration-300 ${
                              justVerifiedId === order.id
                                ? "scale-105 ring-2 ring-emerald-300/70"
                                : ""
                            }`}
                          >
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                            <span>Paid</span>
                            <span className="text-emerald-300">•</span>
                            <span className="font-medium text-emerald-800">
                              {PAYMENT_LABELS[order.paymentMethod] ||
                                order.paymentMethod}
                            </span>
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() => void handleVerifyPayment(order)}
                              title={`Verify ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod} payment`}
                              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-semibold text-[#8A6D1D] transition-all hover:border-emerald-600 hover:bg-emerald-600 hover:text-white hover:shadow-[0_0_10px_rgba(16,185,129,0.3)] active:scale-95 disabled:opacity-60"
                            >
                              <Zap size={11} className="shrink-0" />
                              <span>Verify Payment</span>
                            </button>
                            <span className="text-[11px] font-medium text-slate-400">
                              {PAYMENT_LABELS[order.paymentMethod] ||
                                order.paymentMethod}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) =>
                            void handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-semibold outline-none ${
                            STATUS_STYLES[order.status]
                          }`}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            title="View Invoice"
                            aria-label="View Invoice"
                            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 transition-all hover:bg-slate-100 hover:text-[#0A0A0C]"
                          >
                            <FileText size={15} />
                          </button>
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Chat Customer"
                            aria-label="Chat Customer"
                            className="rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 p-2 text-[#25D366] transition-all hover:bg-[#25D366] hover:text-white"
                          >
                            <MessageCircle size={15} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details & Invoice Modal */}
      {selectedOrder ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0C]/65 p-4 backdrop-blur-xs print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
        >
          <div
            id="sm-invoice-print"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl sm:p-8 print:max-h-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
          >
            {/* High-Fashion Receipt Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
                  SM SHOES • Official Receipt
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#0A0A0C]">
                  Order #{selectedOrder.orderNumber}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedOrder.createdAt
                    ? new Date(selectedOrder.createdAt).toLocaleString()
                    : ""}
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                {selectedOrder.isPaid ? (
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300/90 bg-emerald-50/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800">
                    <CheckCircle2 size={13} className="shrink-0 text-emerald-600" />
                    <span>VERIFIED • PAID</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={updatingId === selectedOrder.id}
                    onClick={() => void handleVerifyPayment(selectedOrder)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-semibold text-[#8A6D1D] transition-all hover:border-emerald-600 hover:bg-emerald-600 hover:text-white active:scale-95 disabled:opacity-60 print:hidden"
                  >
                    <Zap size={11} className="shrink-0" />
                    Verify Payment
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  title="Close"
                  aria-label="Close invoice modal"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#0A0A0C] print:hidden"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Customer & Payment Details */}
            <div className="mt-5 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Customer &amp; Delivery
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0A0A0C]">
                  {selectedOrder.customerName}
                </p>
                <p className="text-xs text-slate-600">
                  {selectedOrder.customerPhone}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {selectedOrder.city}
                  {selectedOrder.address ? ` — ${selectedOrder.address}` : ""}
                </p>
                {selectedOrder.notes ? (
                  <p className="mt-1 text-xs italic text-slate-500">
                    Note: {selectedOrder.notes}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Payment &amp; Status
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0A0A0C]">
                  {PAYMENT_LABELS[selectedOrder.paymentMethod] ||
                    selectedOrder.paymentMethod}
                </p>
                {selectedOrder.paymentReference ? (
                  <p className="font-mono text-xs text-slate-600">
                    Ref: {selectedOrder.paymentReference}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-block rounded-full border border-slate-200 bg-white px-3 py-0.5 text-xs font-semibold capitalize text-[#0A0A0C]">
                    Status: {selectedOrder.status}
                  </span>
                  {selectedOrder.isPaid ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Paid
                      {selectedOrder.paidAt
                        ? ` • ${new Date(selectedOrder.paidAt).toLocaleDateString()}`
                        : ""}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                      Unpaid
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Shoe</th>
                    <th className="px-4 py-2.5">Size / Color</th>
                    <th className="px-4 py-2.5 text-center">Qty</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedOrder.items.map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`}>
                      <td className="px-4 py-3 font-semibold text-[#0A0A0C]">
                        {item.productName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        Size {item.size} · {item.color}
                      </td>
                      <td className="px-4 py-3 text-center font-medium">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatPrice(item.unitPrice * item.quantity, "ETB")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatPrice(selectedOrder.subtotal, "ETB")}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span>
                  {selectedOrder.deliveryFee === 0
                    ? "FREE"
                    : formatPrice(selectedOrder.deliveryFee, "ETB")}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-[#0A0A0C]">
                <span>Total</span>
                <span>{formatPrice(selectedOrder.total, "ETB")}</span>
              </div>
            </div>

            {/* Smart WhatsApp Templates + Print */}
            <div className="mt-6 space-y-3 rounded-2xl border border-[#D4AF37]/30 bg-[#FAF9F6] p-4 print:hidden">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Smart WhatsApp Communication
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#D4AF37]"
                >
                  {WHATSAPP_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleSendTemplate(selectedOrder)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0A0A0C] px-4 py-2 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#1a1a20]"
                >
                  <MessageCircle size={14} />
                  Send via WhatsApp
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0A0A0C] shadow-xs transition-all hover:bg-[#b89328] hover:text-white active:scale-95"
              >
                <Printer size={14} />
                Print Invoice
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
