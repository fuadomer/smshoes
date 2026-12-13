"use client";

import { useAdminSearch } from "@/components/admin/AdminShell";
import { db } from "@/lib/firebase";
import { getCategories } from "@/lib/services/categories";
import { getOrders, updateOrderStatus } from "@/lib/services/orders";
import { getProducts } from "@/lib/services/products";
import { seedDemoData } from "@/lib/services/seed";
import { buildWhatsAppUrl, formatPrice } from "@/lib/utils";
import type {
  Category,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
} from "@/types";
import { collection, onSnapshot } from "firebase/firestore";
import {
  ArrowRight,
  CheckCircle2,
  Footprints,
  Loader2,
  MessageCircle,
  Package,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  ebirr: "E-birr",
  kaafi: "Kaafi",
  cbe: "CBE Bank",
};

const COLUMNS: {
  status: OrderStatus;
  title: string;
  nextStatus?: OrderStatus;
  nextLabel?: string;
}[] = [
  {
    status: "pending",
    title: "Pending",
    nextStatus: "confirmed",
    nextLabel: "Confirm",
  },
  {
    status: "confirmed",
    title: "Confirmed",
    nextStatus: "shipped",
    nextLabel: "Ship",
  },
  {
    status: "shipped",
    title: "Shipped",
    nextStatus: "delivered",
    nextLabel: "Deliver",
  },
  { status: "delivered", title: "Delivered" },
];

function greetingFor(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Donut({
  parts,
}: {
  parts: { label: string; value: number; color: string }[];
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth="12"
          />
          {total > 0
            ? parts.map((part) => {
                const length = (part.value / total) * circumference;
                const circle = (
                  <circle
                    key={part.label}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={part.color}
                    strokeWidth="12"
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={-offset}
                    transform="rotate(-90 60 60)"
                  />
                );
                offset += length;
                return circle;
              })
            : null}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-semibold">{total}</p>
            <p className="text-[11px] text-slate-500">Total Orders</p>
          </div>
        </div>
      </div>
      <ul className="flex-1 space-y-2 text-sm">
        {parts.map((part) => {
          const pct = total > 0 ? Math.round((part.value / total) * 100) : 0;
          return (
            <li key={part.label} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: part.color }}
              />
              <span className="text-slate-600">{part.label}</span>
              <span className="ml-auto font-semibold text-[#0A0A0C]">
                {part.value}{" "}
                <span className="text-xs font-normal text-slate-400">
                  ({pct}%)
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { query } = useAdminSearch();
  const [now, setNow] = useState<Date | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [seeding, setSeeding] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  }

  async function loadFallback() {
    setLoading(true);
    setError("");
    try {
      const [nextProducts, nextCategories, nextOrders] = await Promise.all([
        getProducts(),
        getCategories(),
        getOrders(),
      ]);
      setProducts(nextProducts);
      setCategories(nextCategories);
      setOrders(nextOrders);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not load the dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setNow(new Date());

    if (!db) {
      void loadFallback();
      return;
    }

    let settled = 0;
    const markSettled = () => {
      settled += 1;
      if (settled >= 3) setLoading(false);
    };

    const unsubProducts = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        setProducts(
          snapshot.docs.map((entry) => ({
            id: entry.id,
            ...(entry.data() as Omit<Product, "id">),
          }))
        );
        markSettled();
      },
      () => markSettled()
    );

    const unsubCategories = onSnapshot(
      collection(db, "categories"),
      (snapshot) => {
        setCategories(
          snapshot.docs
            .map((entry) => ({
              id: entry.id,
              ...(entry.data() as Omit<Category, "id">),
            }))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        );
        markSettled();
      },
      () => markSettled()
    );

    const unsubOrders = onSnapshot(
      collection(db, "orders"),
      (snapshot) => {
        setOrders(
          snapshot.docs
            .map((entry) => ({
              id: entry.id,
              ...(entry.data() as Omit<Order, "id">),
            }))
            .sort((a, b) =>
              (b.createdAt || "").localeCompare(a.createdAt || "")
            )
        );
        markSettled();
      },
      () => markSettled()
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubOrders();
    };
  }, []);

  const searchTerm = query.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    if (!searchTerm) return orders;
    return orders.filter(
      (order) =>
        order.customerName.toLowerCase().includes(searchTerm) ||
        order.orderNumber.toLowerCase().includes(searchTerm) ||
        order.city.toLowerCase().includes(searchTerm) ||
        order.customerPhone.toLowerCase().includes(searchTerm)
    );
  }, [orders, searchTerm]);

  const filteredProducts = useMemo(() => {
    if (!searchTerm) return products;
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.categoryName.toLowerCase().includes(searchTerm)
    );
  }, [products, searchTerm]);

  const metrics = useMemo(() => {
    const activeShoes = products.filter((product) => product.isActive).length;
    const pending = orders.filter((order) => order.status === "pending").length;
    const revenue = orders
      .filter((order) => order.status !== "cancelled")
      .reduce((sum, order) => sum + order.total, 0);

    const stockByCategory = categories.map((category) => {
      const units = products
        .filter((product) => product.categoryId === category.id)
        .reduce((sum, product) => sum + product.stock, 0);
      return { name: category.name, units };
    });
    const maxStock = Math.max(1, ...stockByCategory.map((row) => row.units));

    const completed = orders.filter(
      (order) => order.status === "delivered"
    ).length;
    const inProgress = orders.filter(
      (order) => order.status === "confirmed" || order.status === "shipped"
    ).length;

    const nonCancelled = orders.filter((order) => order.status !== "cancelled");
    const payments = (Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map(
      (method) => {
        const matching = nonCancelled.filter(
          (order) => order.paymentMethod === method
        );
        return {
          method,
          label: PAYMENT_LABEL[method],
          count: matching.length,
          total: matching.reduce((sum, order) => sum + order.total, 0),
        };
      }
    );

    return {
      activeShoes,
      pending,
      revenue,
      stockByCategory,
      maxStock,
      completed,
      inProgress,
      payments,
      nonCancelledCount: nonCancelled.length,
    };
  }, [products, categories, orders]);

  const empty = !loading && products.length === 0 && categories.length === 0;

  async function handleSeed() {
    setSeeding(true);
    setError("");
    try {
      await seedDemoData();
      showToast("Demo shoes and categories loaded.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Seed failed.");
    } finally {
      setSeeding(false);
    }
  }

  async function handleStatusUpdate(order: Order, nextStatus: OrderStatus) {
    setUpdatingOrderId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus);
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, status: nextStatus } : item
        )
      );
      showToast(`Order #${order.orderNumber} marked ${nextStatus}.`);
    } catch {
      setError("Could not update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  }

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0C] px-4 py-3 text-xs font-semibold text-[#FAF9F6] shadow-xl">
          <CheckCircle2 size={15} className="text-[#D4AF37]" />
          {toast}
        </div>
      ) : null}

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-[#0A0A0C]">
            {now ? `${greetingFor(now)}, SM SHOES!` : "SM SHOES"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            A quiet view of shoes, orders, and payments.
          </p>
        </div>
        <p className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          {now
            ? now.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : "Today"}
        </p>
      </header>

      {error ? (
        <p className="rounded-2xl border border-[#E56B91]/30 bg-[#FDF2F5] px-4 py-3 text-sm text-[#0A0A0C]">
          {error}
        </p>
      ) : null}

      {searchTerm ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D4AF37]/30 bg-white px-4 py-3 text-xs text-slate-600">
          <span>
            Filtering dashboard by{" "}
            <strong className="text-[#0A0A0C]">&ldquo;{query}&rdquo;</strong> —{" "}
            {filteredOrders.length} matching{" "}
            {filteredOrders.length === 1 ? "order" : "orders"},{" "}
            {filteredProducts.length} matching{" "}
            {filteredProducts.length === 1 ? "shoe" : "shoes"}
          </span>
          {filteredProducts.length > 0 ? (
            <Link
              href="/admin/products"
              className="font-semibold text-[#D4AF37] hover:underline"
            >
              View matching shoes →
            </Link>
          ) : null}
        </div>
      ) : null}

      {empty ? (
        <div className="rounded-2xl border border-dashed border-[#D4AF37]/50 bg-white px-6 py-8 text-center">
          <p className="font-display text-2xl">The catalog is empty</p>
          <p className="mt-1 text-sm text-slate-500">
            Add sample luxury shoes and categories in one step.
          </p>
          <button
            type="button"
            onClick={() => void handleSeed()}
            disabled={seeding}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0A0A0C] px-5 py-2.5 text-sm font-semibold text-[#D4AF37] disabled:opacity-60"
          >
            {seeding ? <Loader2 size={14} className="animate-spin" /> : null}
            Seed Sample Shoes &amp; Categories
          </button>
        </div>
      ) : null}

      {/* 4 Interactive KPI Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-2xl bg-white"
              />
            ))
          : [
              {
                label: "Active Shoes",
                value: String(metrics.activeShoes),
                hint: "Live in the catalog",
                href: "/admin/products",
                icon: <Footprints size={18} />,
                badge: "bg-[#D4AF37] text-[#0A0A0C]",
              },
              {
                label: "Total Orders",
                value: String(orders.length),
                hint: "Every checkout",
                href: "/admin/orders",
                icon: <ShoppingBag size={18} />,
                badge: "bg-[#E56B91] text-white",
              },
              {
                label: "Pending Orders",
                value: String(metrics.pending),
                hint: "Waiting for confirmation",
                href: "/admin/orders?status=pending",
                icon: <Package size={18} />,
                badge: "bg-amber-400 text-[#0A0A0C]",
              },
              {
                label: "Total Revenue",
                value: formatPrice(metrics.revenue),
                hint: "Excludes cancelled",
                href: "/admin/orders",
                icon: <Wallet size={18} />,
                badge: "bg-[#0A0A0C] text-[#D4AF37]",
              },
            ].map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#D4AF37]/60 hover:shadow-md"
              >
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-full transition-transform group-hover:scale-105 ${card.badge}`}
                >
                  {card.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500">
                    {card.label}
                  </p>
                  <p className="truncate text-2xl font-semibold text-[#0A0A0C]">
                    {card.value}
                  </p>
                  <p className="text-xs text-slate-400">{card.hint}</p>
                </div>
              </Link>
            ))}
      </section>

      {/* Analytics Row */}
      <section className="grid gap-4 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold">Collection Stock Progress</h2>
          <p className="mt-1 text-xs text-slate-500">
            Units on hand by category
          </p>
          <div className="mt-5 space-y-4">
            {loading ? (
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            ) : metrics.stockByCategory.length === 0 ? (
              <p className="text-sm text-slate-500">No categories yet.</p>
            ) : (
              metrics.stockByCategory.map((row) => (
                <div key={row.name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{row.name}</span>
                    <span className="text-slate-500">{row.units} pcs</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E56B91]"
                      style={{
                        width: `${Math.round((row.units / metrics.maxStock) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold">Orders Overview</h2>
          <p className="mt-1 text-xs text-slate-500">
            Completed, in progress, and pending
          </p>
          <div className="mt-5">
            {loading ? (
              <div className="h-36 animate-pulse rounded-xl bg-slate-100" />
            ) : (
              <Donut
                parts={[
                  {
                    label: "Completed",
                    value: metrics.completed,
                    color: "#059669",
                  },
                  {
                    label: "In Progress",
                    value: metrics.inProgress,
                    color: "#D4AF37",
                  },
                  {
                    label: "Pending",
                    value: metrics.pending,
                    color: "#E56B91",
                  },
                ]}
              />
            )}
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold">Payment Channels</h2>
          <p className="mt-1 text-xs text-slate-500">
            Cash, E-birr, Kaafi, and CBE Bank
          </p>
          <div className="mt-5 space-y-4">
            {loading ? (
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            ) : (
              metrics.payments.map((row) => {
                const width =
                  metrics.nonCancelledCount === 0
                    ? 0
                    : Math.round((row.count / metrics.nonCancelledCount) * 100);
                return (
                  <div key={row.method}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{row.label}</span>
                      <span className="text-slate-500">
                        {row.count} · {formatPrice(row.total)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#0A0A0C] transition-all duration-500"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </section>

      {/* Interactive Kanban Orders Pipeline */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Orders Pipeline</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#D4AF37] hover:underline"
          >
            Open Full Orders Table →
          </Link>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((column) => {
            const cards = filteredOrders.filter(
              (order) => order.status === column.status
            );
            return (
              <div
                key={column.status}
                className="rounded-2xl bg-slate-100/80 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold">{column.title}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">
                    {cards.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {loading ? (
                    <div className="h-24 animate-pulse rounded-xl bg-white" />
                  ) : cards.length === 0 ? (
                    <p className="rounded-xl bg-white/70 px-3 py-6 text-center text-xs text-slate-400">
                      No orders
                    </p>
                  ) : (
                    cards.map((order) => {
                      const whatsappUrl = buildWhatsAppUrl(
                        order.customerPhone,
                        `Hello ${order.customerName}, this is SM SHOES! Your order #${order.orderNumber} is currently ${order.status}.`
                      );
                      const isUpdating = updatingOrderId === order.id;

                      return (
                        <article
                          key={order.id}
                          className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#0A0A0C]">
                                {order.customerName}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {order.city || "Jigjiga"} ·{" "}
                                <span className="font-mono text-[10px]">
                                  {order.orderNumber}
                                </span>
                              </p>
                            </div>
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Chat with ${order.customerName} on WhatsApp`}
                              aria-label={`Chat with ${order.customerName} on WhatsApp`}
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0A0A0C] text-[#D4AF37] transition-transform hover:scale-105"
                            >
                              <MessageCircle size={13} />
                            </a>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#0A0A0C]">
                              {formatPrice(order.total)}
                            </p>
                            <span className="rounded-full bg-[#FDF2F5] px-2 py-0.5 text-[11px] font-medium text-[#E56B91]">
                              {PAYMENT_LABEL[order.paymentMethod] ||
                                order.paymentMethod}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5">
                            <select
                              value={order.status}
                              disabled={isUpdating}
                              onChange={(e) =>
                                void handleStatusUpdate(
                                  order,
                                  e.target.value as OrderStatus
                                )
                              }
                              aria-label={`Status for ${order.customerName}`}
                              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 outline-none focus:border-[#D4AF37]"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>

                            {column.nextStatus && column.nextLabel ? (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  void handleStatusUpdate(
                                    order,
                                    column.nextStatus as OrderStatus
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-2.5 py-1 text-[11px] font-semibold text-[#0A0A0C] transition-colors hover:bg-[#D4AF37] disabled:opacity-50"
                              >
                                {isUpdating ? (
                                  <Loader2
                                    size={11}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <>
                                    {column.nextLabel}
                                    <ArrowRight size={11} />
                                  </>
                                )}
                              </button>
                            ) : null}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
