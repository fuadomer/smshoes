"use client";

import { getOrders } from "@/lib/services/orders";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings,
  updateSiteSettings,
} from "@/lib/services/settings";
import type { PaymentMethod, SiteSettings } from "@/types";
import {
  CheckCircle2,
  Download,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminStoreSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }

  useEffect(() => {
    let active = true;
    getSiteSettings()
      .then((loaded) => {
        if (active) setSettings(loaded);
      })
      .catch(() => {
        if (active) setSettings(DEFAULT_SITE_SETTINGS);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const shop = settings.shop ?? DEFAULT_SITE_SETTINGS.shop!;

  function getAccount(method: PaymentMethod) {
    return (
      settings.paymentAccounts.find((a) => a.method === method) ?? {
        method,
        label: method.toUpperCase(),
        accountName: "SM SHOES",
        accountNumber: "",
        instructions: "",
        enabled: true,
      }
    );
  }

  function updateAccount(
    method: PaymentMethod,
    field: "accountName" | "accountNumber" | "instructions" | "enabled",
    value: string | boolean
  ) {
    setSettings((prev) => {
      const exists = prev.paymentAccounts.some((a) => a.method === method);
      const nextAccounts = exists
        ? prev.paymentAccounts.map((a) =>
            a.method === method ? { ...a, [field]: value } : a
          )
        : [
            ...prev.paymentAccounts,
            { ...getAccount(method), [field]: value },
          ];
      return { ...prev, paymentAccounts: nextAccounts };
    });
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateSiteSettings(settings);
      showToast("Store settings saved to Firestore.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Failed to save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleExportOrders() {
    setExporting(true);
    setError("");
    try {
      const orders = await getOrders();
      const headers = [
        "Order Number",
        "Date",
        "Customer Name",
        "Phone",
        "City",
        "Address",
        "Items",
        "Subtotal",
        "Delivery Fee",
        "Total (ETB)",
        "Payment Method",
        "Payment Reference",
        "Status",
      ];

      const rows = orders.map((order) => [
        order.orderNumber,
        order.createdAt,
        order.customerName,
        order.customerPhone,
        order.city,
        order.address,
        order.items
          .map((i) => `${i.productName} (${i.size}/${i.color}) x${i.quantity}`)
          .join(" | "),
        order.subtotal,
        order.deliveryFee,
        order.total,
        order.paymentMethod.toUpperCase(),
        order.paymentReference,
        order.status,
      ]);

      const csvContent =
        "\uFEFF" +
        [headers, ...rows]
          .map((row) => row.map(escapeCsvCell).join(","))
          .join("\n");

      const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `smshoes-orders-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(`Exported ${orders.length} orders to CSV.`);
    } catch {
      setError("Failed to export orders.");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center rounded-2xl border border-slate-200/80 bg-white p-16">
        <Loader2 size={28} className="animate-spin text-[#D4AF37]" />
        <p className="mt-3 text-sm text-slate-500">Loading store settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0C] px-4 py-3 text-xs font-semibold text-[#FAF9F6] shadow-xl">
          <CheckCircle2 size={16} className="text-[#D4AF37]" />
          {toast}
        </div>
      ) : null}

      {/* Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Commerce &amp; Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0A0A0C] sm:text-4xl">
            Store Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure payment accounts, ETB currency &amp; delivery rules, and
            export order backups.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportOrders}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37] bg-[#0A0A0C] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37] shadow-sm transition-transform hover:scale-[1.02] disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Download size={14} />
          )}
          Export Orders to Excel/CSV
        </button>
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Currency & Delivery Rules */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
            Currency &amp; Delivery Rules
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Store Currency
              </span>
              <input
                type="text"
                value={settings.currency}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    currency: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="ETB"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#D4AF37]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Standard Delivery Fee ({settings.currency || "ETB"})
              </span>
              <input
                type="number"
                min={0}
                value={settings.deliveryFee}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    deliveryFee: Number(e.target.value) || 0,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Free Delivery Threshold ({settings.currency || "ETB"})
              </span>
              <input
                type="number"
                min={0}
                value={shop.freeDeliveryThreshold}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  setSettings((prev) => ({
                    ...prev,
                    freeDeliveryThreshold: val,
                    shop: { ...shop, freeDeliveryThreshold: val },
                  }));
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
              />
            </label>
          </div>
        </section>

        {/* Payment Accounts */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[#D4AF37]" />
            <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
              Payment Accounts
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {(
              [
                { method: "ebirr", title: "E-birr Account" },
                { method: "kaafi", title: "Kaafi Account" },
                { method: "cbe", title: "CBE Bank Account" },
                { method: "cash", title: "Cash on Delivery" },
              ] as const
            ).map((item) => {
              const acc = getAccount(item.method);
              return (
                <div
                  key={item.method}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                      {item.title}
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={acc.enabled}
                        onChange={(e) =>
                          updateAccount(
                            item.method,
                            "enabled",
                            e.target.checked
                          )
                        }
                        className="size-4 accent-[#D4AF37]"
                      />
                      Enabled
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">
                        Account Name / Branch
                      </span>
                      <input
                        type="text"
                        value={acc.accountName}
                        onChange={(e) =>
                          updateAccount(
                            item.method,
                            "accountName",
                            e.target.value
                          )
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">
                        Account Number
                      </span>
                      <input
                        type="text"
                        value={acc.accountNumber}
                        onChange={(e) =>
                          updateAccount(
                            item.method,
                            "accountNumber",
                            e.target.value
                          )
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Customer Instructions
                    </span>
                    <input
                      type="text"
                      value={acc.instructions}
                      onChange={(e) =>
                        updateAccount(
                          item.method,
                          "instructions",
                          e.target.value
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#D4AF37]"
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
          >
            {error}
          </p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0C] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4AF37] shadow-md transition-transform hover:scale-[1.02] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            {saving ? "Saving..." : "Save Store Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
