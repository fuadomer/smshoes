"use client";

import { useCart } from "@/components/store/CartProvider";
import { createOrder, createOrderNumber } from "@/lib/services/orders";
import { DEFAULT_SITE_SETTINGS } from "@/lib/services/settings";
import { buildWhatsAppUrl, formatPrice } from "@/lib/utils";
import type { PaymentAccount, PaymentMethod, SiteSettings } from "@/types";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";

const DEFAULT_WHATSAPP = "251911000000";

const FALLBACK_PAYMENT_ACCOUNTS: Record<PaymentMethod, PaymentAccount> = {
  cash: {
    method: "cash",
    label: "Cash on Delivery",
    accountName: "SM SHOES Courier",
    accountNumber: "Pay upon arrival",
    instructions: "Pay in cash when your order is delivered to your door.",
    enabled: true,
  },
  ebirr: {
    method: "ebirr",
    label: "E-birr",
    accountName: "SM SHOES",
    accountNumber: "+251 911 000 000",
    instructions: "Transfer the total via E-birr and share the screenshot on WhatsApp.",
    enabled: true,
  },
  kaafi: {
    method: "kaafi",
    label: "Kaafi",
    accountName: "SM SHOES",
    accountNumber: "251911000000",
    instructions: "Send the total via Kaafi and include your transaction reference.",
    enabled: true,
  },
  cbe: {
    method: "cbe",
    label: "CBE",
    accountName: "SM SHOES Trading",
    accountNumber: "1000 4589 2310 7",
    instructions: "Transfer to Commercial Bank of Ethiopia (CBE) and share the receipt.",
    enabled: true,
  },
};

export function CartDrawer({ settings }: { settings?: SiteSettings }) {
  const {
    items,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartCount,
    subtotal,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  const [activeTab, setActiveTab] = useState<"bag" | "checkout">("bag");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState("");

  if (!isCartOpen) return null;

  const activeSettings = settings ?? DEFAULT_SITE_SETTINGS;
  const threshold =
    activeSettings.freeDeliveryThreshold > 0
      ? activeSettings.freeDeliveryThreshold
      : 3000;
  const baseDeliveryFee =
    activeSettings.deliveryFee > 0 ? activeSettings.deliveryFee : 200;
  const deliveryFee =
    subtotal === 0 || subtotal >= threshold ? 0 : baseDeliveryFee;
  const total = subtotal + deliveryFee;
  const currency = activeSettings.currency || "ETB";
  const whatsappNumber =
    activeSettings.whatsappNumber.trim() || DEFAULT_WHATSAPP;

  const paymentAccounts = (
    ["cash", "ebirr", "kaafi", "cbe"] as PaymentMethod[]
  ).map((method) => {
    const configured = activeSettings.paymentAccounts?.find(
      (account) => account.method === method
    );
    const fallback = FALLBACK_PAYMENT_ACCOUNTS[method];
    return {
      method,
      label: configured?.label || fallback.label,
      accountName: configured?.accountName || fallback.accountName,
      accountNumber: configured?.accountNumber || fallback.accountNumber,
      instructions: configured?.instructions || fallback.instructions,
      enabled: configured?.enabled ?? true,
    };
  });

  const selectedAccount =
    paymentAccounts.find((account) => account.method === paymentMethod) ??
    FALLBACK_PAYMENT_ACCOUNTS[paymentMethod];

  async function handleCheckoutSubmit(event: FormEvent) {
    event.preventDefault();
    if (items.length === 0) return;

    setError("");
    if (!customerName.trim() || !customerPhone.trim() || !city.trim()) {
      setError("Please enter your name, phone number, and delivery city/address.");
      return;
    }

    setSubmitting(true);
    const orderNumber = createOrderNumber();

    const orderItems = items.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      slug: item.product.slug,
      imageUrl: item.product.images[0] ?? "",
      size: item.selectedSize,
      color: item.selectedColor,
      quantity: item.quantity,
      unitPrice: item.product.price,
    }));

    try {
      await createOrder({
        orderNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        city: city.trim(),
        address: address.trim() || city.trim(),
        notes: notes.trim(),
        items: orderItems,
        subtotal,
        deliveryFee,
        total,
        paymentMethod,
        paymentReference: paymentReference.trim(),
        paymentProofUrl: "",
      });
    } catch {
      // Allow WhatsApp order confirmation even if Firestore write fails offline
    }

    const lines = [
      `*SM SHOES — New Order Receipt*`,
      `Order #: *${orderNumber}*`,
      ``,
      `*Items:*`,
      ...items.map(
        (item, idx) =>
          `${idx + 1}. ${item.product.name} (Size ${item.selectedSize}, ${item.selectedColor}) x${item.quantity} — ${formatPrice(item.product.price * item.quantity, currency)}`
      ),
      ``,
      `Subtotal: ${formatPrice(subtotal, currency)}`,
      `Delivery: ${deliveryFee === 0 ? "FREE" : formatPrice(deliveryFee, currency)}`,
      `*Total: ${formatPrice(total, currency)}*`,
      ``,
      `*Payment Method:* ${selectedAccount.label}`,
      paymentReference.trim()
        ? `Payment Ref: ${paymentReference.trim()}`
        : null,
      ``,
      `*Customer Details:*`,
      `Name: ${customerName.trim()}`,
      `Phone: ${customerPhone.trim()}`,
      `City / Address: ${city.trim()}${address.trim() ? ` — ${address.trim()}` : ""}`,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
    ].filter(Boolean);

    const whatsappUrl = buildWhatsAppUrl(whatsappNumber, lines.join("\n"));
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");

    clearCart();
    setConfirmedOrderNumber(orderNumber);
    setSubmitting(false);
  }

  function closeDrawer() {
    setConfirmedOrderNumber("");
    setError("");
    setIsCartOpen(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0A0A0C]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
    >
      <div className="absolute inset-0" onClick={closeDrawer} />

      <aside className="relative flex h-full w-full max-w-lg flex-col bg-[#FAF9F6] text-[#0A0A0C] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4AF37]/25 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} className="text-[#D4AF37]" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Your Luxury Bag
              </h2>
              <p className="text-xs text-[#0A0A0C]/55">
                {cartCount} {cartCount === 1 ? "pair" : "pairs"} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#0A0A0C]/10 text-[#0A0A0C]/70 transition-colors hover:border-[#D4AF37] hover:text-[#0A0A0C]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        {!confirmedOrderNumber && items.length > 0 ? (
          <div className="grid grid-cols-2 border-b border-[#0A0A0C]/10 bg-white px-6">
            <button
              type="button"
              onClick={() => setActiveTab("bag")}
              className={`border-b-2 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${
                activeTab === "bag"
                  ? "border-[#D4AF37] text-[#0A0A0C]"
                  : "border-transparent text-[#0A0A0C]/45 hover:text-[#0A0A0C]"
              }`}
            >
              1. Bag ({cartCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("checkout")}
              className={`border-b-2 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${
                activeTab === "checkout"
                  ? "border-[#D4AF37] text-[#0A0A0C]"
                  : "border-transparent text-[#0A0A0C]/45 hover:text-[#0A0A0C]"
              }`}
            >
              2. Checkout &amp; Pay
            </button>
          </div>
        ) : null}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrderNumber ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
                <CheckCircle2 size={34} />
              </div>
              <h3 className="mt-5 font-display text-3xl text-[#0A0A0C]">
                Mahadsanid! Order Placed
              </h3>
              <p className="mt-2 text-sm text-[#0A0A0C]/65">
                Order Reference:{" "}
                <span className="font-mono font-semibold text-[#0A0A0C]">
                  {confirmedOrderNumber}
                </span>
              </p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#0A0A0C]/60">
                Your order has been saved and WhatsApp has been opened with your
                receipt. Our SM SHOES concierge will confirm delivery shortly.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-7 rounded-full bg-[#0A0A0C] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37] transition-colors hover:bg-[#141418]"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#E56B91]/10 text-[#E56B91]">
                <ShoppingBag size={28} />
              </div>
              <h3 className="mt-4 font-display text-2xl text-[#0A0A0C]">
                Your bag is empty
              </h3>
              <p className="mt-2 max-w-xs text-sm text-[#0A0A0C]/55">
                Explore our signature heels, flats, and evening silhouettes to
                add your favorite pairs.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-6 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#0A0A0C] transition-colors hover:bg-[#b89328]"
              >
                Explore Collection
              </button>
            </div>
          ) : activeTab === "bag" ? (
            <div className="space-y-4">
              {items.map((item) => (
                <article
                  key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                  className="flex gap-4 rounded-2xl border border-[#0A0A0C]/10 bg-white p-3.5 shadow-xs"
                >
                  <img
                    src={
                      item.product.images[0] ||
                      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=400&q=80"
                    }
                    alt={item.product.name}
                    className="h-24 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E56B91]">
                          {item.product.categoryName || "Luxury Footwear"}
                        </p>
                        <h3 className="font-display text-lg font-semibold leading-tight text-[#0A0A0C]">
                          {item.product.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#0A0A0C]/60">
                          Size {item.selectedSize} · {item.selectedColor}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor
                          )
                        }
                        aria-label={`Remove ${item.product.name}`}
                        className="text-[#0A0A0C]/35 transition-colors hover:text-[#E56B91]"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#0A0A0C]/15 bg-[#FAF9F6]">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.selectedSize,
                              item.selectedColor,
                              item.quantity - 1
                            )
                          }
                          aria-label="Decrease quantity"
                          className="grid h-7 w-7 place-items-center text-[#0A0A0C]/70 hover:text-[#0A0A0C]"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="px-2.5 text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.selectedSize,
                              item.selectedColor,
                              item.quantity + 1
                            )
                          }
                          aria-label="Increase quantity"
                          className="grid h-7 w-7 place-items-center text-[#0A0A0C]/70 hover:text-[#0A0A0C]"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <p className="text-sm font-semibold text-[#0A0A0C]">
                        {formatPrice(
                          item.product.price * item.quantity,
                          currency
                        )}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <form
              id="smshoes-checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="space-y-4"
            >
              <div className="rounded-2xl border border-[#0A0A0C]/10 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                  Delivery Details
                </p>

                <label className="block">
                  <span className="text-xs font-medium text-[#0A0A0C]/75">
                    Customer Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Halima Hassan"
                    className="mt-1 w-full rounded-xl border border-[#0A0A0C]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#0A0A0C]/75">
                    Phone Number (WhatsApp) *
                  </span>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. +251 911 234 567"
                    className="mt-1 w-full rounded-xl border border-[#0A0A0C]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-[#0A0A0C]/75">
                      Delivery City *
                    </span>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Jigjiga / Addis Ababa"
                      className="mt-1 w-full rounded-xl border border-[#0A0A0C]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#0A0A0C]/75">
                      Street / Landmark
                    </span>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Bole / Main Road"
                      className="mt-1 w-full rounded-xl border border-[#0A0A0C]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#0A0A0C]/75">
                    Order Notes
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred delivery time or fit note..."
                    className="mt-1 w-full rounded-xl border border-[#0A0A0C]/15 bg-[#FAF9F6] px-3.5 py-2 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
              </div>

              {/* Payment Method Selector */}
              <div className="rounded-2xl border border-[#0A0A0C]/10 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                  Payment Method
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {paymentAccounts.map((account) => (
                    <button
                      key={account.method}
                      type="button"
                      onClick={() => setPaymentMethod(account.method)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                        paymentMethod === account.method
                          ? "border-[#D4AF37] bg-[#D4AF37]/12 text-[#0A0A0C] shadow-xs"
                          : "border-[#0A0A0C]/10 bg-[#FAF9F6] text-[#0A0A0C]/70 hover:border-[#D4AF37]/50"
                      }`}
                    >
                      {account.label}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0C] p-3.5 text-[#FAF9F6]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    {selectedAccount.label} Account Info
                  </p>
                  <p className="mt-1 text-xs font-medium">
                    Account Name: {selectedAccount.accountName}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#F5E6B3]">
                    {selectedAccount.accountNumber}
                  </p>
                  <p className="mt-1.5 text-[11px] text-white/70">
                    {selectedAccount.instructions}
                  </p>
                </div>

                {paymentMethod !== "cash" ? (
                  <label className="block">
                    <span className="text-xs font-medium text-[#0A0A0C]/75">
                      Transaction / Reference ID (Optional)
                    </span>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="Paste SMS reference number"
                      className="mt-1 w-full rounded-xl border border-[#0A0A0C]/15 bg-[#FAF9F6] px-3.5 py-2 text-sm outline-none focus:border-[#D4AF37]"
                    />
                  </label>
                ) : null}
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-[#E56B91]/40 bg-[#FDF2F5] px-4 py-2.5 text-xs font-medium text-[#0A0A0C]"
                >
                  {error}
                </p>
              ) : null}
            </form>
          )}
        </div>

        {/* Footer Totals & CTA */}
        {!confirmedOrderNumber && items.length > 0 ? (
          <div className="border-t border-[#D4AF37]/25 bg-white px-6 py-4 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#0A0A0C]/65">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-[#0A0A0C]/65">
                <span>Delivery (Free over {formatPrice(threshold, currency)})</span>
                <span className={deliveryFee === 0 ? "font-semibold text-[#D4AF37]" : ""}>
                  {deliveryFee === 0 ? "FREE" : formatPrice(deliveryFee, currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#0A0A0C]/10 pt-2 text-sm font-bold text-[#0A0A0C]">
                <span>Total</span>
                <span>{formatPrice(total, currency)}</span>
              </div>
            </div>

            {activeTab === "bag" ? (
              <button
                type="button"
                onClick={() => setActiveTab("checkout")}
                className="w-full rounded-full bg-[#0A0A0C] py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37] shadow-md transition-colors hover:bg-[#141418]"
              >
                Proceed to Checkout →
              </button>
            ) : (
              <button
                type="submit"
                form="smshoes-checkout-form"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#e2be4b] to-[#b89328] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#0A0A0C] shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-70"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <MessageCircle size={16} />
                )}
                {submitting
                  ? "Confirming Order..."
                  : "Dalbo Hadda (Confirm Order via WhatsApp)"}
              </button>
            )}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
