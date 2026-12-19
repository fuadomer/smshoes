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
  Gem,
  Loader2,
  MessageCircle,
  Package,
  Printer,
  RefreshCw,
  ShieldCheck,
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
        `Lacagta waa la helay • Payment verified for #${order.orderNumber}!`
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

                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A0A0C]">
                            <Wallet size={11} className="text-[#B89328]" />
                            {PAYMENT_LABELS[order.paymentMethod] ||
                              order.paymentMethod}
                          </span>
                          {order.isPaid ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 px-3 py-1 text-[11px] font-bold text-white shadow-[0_0_16px_rgba(16,185,129,0.45)] transition-all duration-500 ${
                                justVerifiedId === order.id
                                  ? "scale-105 ring-2 ring-[#D4AF37]/70"
                                  : ""
                              }`}
                            >
                              <Gem size={12} className="shrink-0 text-[#F5E6B3]" />
                              <span>Lacagta waa la Helay • Paid ✓</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              <Clock size={10} />
                              Pending Payment
                            </span>
                          )}
                        </div>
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

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {!order.isPaid ? (
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() => void handleVerifyPayment(order)}
                              className="group/verify relative inline-flex animate-pulse items-center gap-1.5 overflow-hidden rounded-full border border-[#D4AF37]/70 bg-gradient-to-r from-[#0A0A0C] via-[#17211d] to-emerald-800 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-[#F5E6B3] shadow-[0_0_16px_rgba(212,175,55,0.35)] transition-all duration-300 hover:animate-none hover:scale-[1.03] hover:border-emerald-300 hover:from-emerald-600 hover:via-emerald-500 hover:to-[#D4AF37] hover:text-[#0A0A0C] hover:shadow-[0_0_24px_rgba(16,185,129,0.55),0_0_14px_rgba(212,175,55,0.45)] active:scale-95 disabled:opacity-60"
                            >
                              <Zap
                                size={12}
                                className="shrink-0 text-[#D4AF37] transition-colors group-hover/verify:text-[#0A0A0C]"
                              />
                              <span className="whitespace-nowrap">
                                Xaqiiji Lacagta (Verify Payment)
                              </span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0C] transition-colors hover:border-[#D4AF37]"
                          >
                            <FileText size={13} className="text-[#D4AF37]" />
                            Invoice
                          </button>
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0C] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#1a1a20]"
                          >
                            <MessageCircle size={13} />
                            WhatsApp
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
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#D4AF37]/30 bg-white p-6 shadow-2xl print:max-h-none print:border-0 print:shadow-none">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                  SM SHOES • Official Invoice
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#0A0A0C]">
                  Order #{selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedOrder.createdAt
                    ? new Date(selectedOrder.createdAt).toLocaleString()
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 text-slate-500 hover:text-[#0A0A0C] print:hidden"
              >
                <X size={18} />
              </button>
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
                  <p className="inline-block rounded-full border border-[#D4AF37]/40 bg-white px-3 py-0.5 text-xs font-semibold capitalize text-[#0A0A0C]">
                    Status: {selectedOrder.status}
                  </p>
                  {selectedOrder.isPaid ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/60 bg-gradient-to-r from-emerald-500 to-teal-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-[0_0_14px_rgba(16,185,129,0.4)]">
                      <Gem size={11} className="text-[#F5E6B3]" />
                      Lacagta waa la Helay • Paid ✓
                    </span>
                  ) : null}
                </div>
                {!selectedOrder.isPaid ? (
                  <button
                    type="button"
                    disabled={updatingId === selectedOrder.id}
                    onClick={() => void handleVerifyPayment(selectedOrder)}
                    className="mt-2.5 inline-flex animate-pulse items-center gap-1.5 rounded-full border border-[#D4AF37]/70 bg-gradient-to-r from-[#0A0A0C] via-[#17211d] to-emerald-800 px-3.5 py-1.5 text-[11px] font-bold text-[#F5E6B3] shadow-[0_0_16px_rgba(212,175,55,0.35)] transition-all duration-300 hover:animate-none hover:scale-[1.03] hover:from-emerald-600 hover:to-[#D4AF37] hover:text-[#0A0A0C] hover:shadow-[0_0_24px_rgba(16,185,129,0.55)] active:scale-95 print:hidden"
                  >
                    <Zap size={12} className="shrink-0" />
                    Xaqiiji Lacagta (Verify Payment)
                  </button>
                ) : null}
              </div>
            </div>

            {/* Official Digital Verification Seal */}
            {selectedOrder.isPaid ? (
              <div className="relative mt-5 overflow-hidden rounded-2xl border-2 border-emerald-500/70 bg-gradient-to-r from-emerald-50 via-white to-emerald-50/80 p-4 shadow-[0_0_24px_rgba(16,185,129,0.18)]">
                <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
                  <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-dashed border-emerald-600 bg-emerald-600/10 text-emerald-700 shadow-inner">
                    <ShieldCheck size={28} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-800">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                      OFFICIALLY VERIFIED &amp; RECEIVED - SM SHOES ATELIER
                    </p>
                    <p className="mt-1 text-xs font-medium text-emerald-700/90">
                      Payment confirmed via{" "}
                      <span className="font-bold text-emerald-900">
                        {PAYMENT_LABELS[selectedOrder.paymentMethod] ||
                          selectedOrder.paymentMethod}
                      </span>
                      {selectedOrder.paidAt
                        ? ` on ${new Date(selectedOrder.paidAt).toLocaleString()}`
                        : ""}
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-600 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white shadow-xs">
                    PAID ✓
                  </span>
                </div>
              </div>
            ) : null}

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

            <div className="mt-5 flex justify-end gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0A0A0C] hover:border-[#D4AF37]"
              >
                <Printer size={14} />
                Print Invoice / Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0A0A0C]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
