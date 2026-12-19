"use client";

import { BrandLogo } from "@/components/ui/BrandLogo";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings,
  updateSiteSettings,
} from "@/lib/services/settings";
import type {
  DeliveryHubItem,
  LogoBgStyle,
  PaymentMethod,
  SiteSettings,
  TestimonialItem,
  ThemeSettings,
} from "@/types";
import {
  BookOpen,
  CheckCircle2,
  Home,
  ImagePlus,
  Loader2,
  Palette,
  Phone,
  Plus,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

type CmsTab = "home" | "shop" | "about" | "contact" | "theme";

const TABS: { id: CmsTab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home Page", icon: Home },
  { id: "shop", label: "Shop & Offers", icon: ShoppingBag },
  { id: "about", label: "About Us", icon: BookOpen },
  { id: "contact", label: "Contact & Atelier", icon: Phone },
  { id: "theme", label: "Theme & Colors", icon: Palette },
];

const THEME_PRESETS: {
  id: string;
  name: string;
  subtitle: string;
  theme: ThemeSettings;
}[] = [
  {
    id: "royal-obsidian",
    name: "Royal Obsidian",
    subtitle: "Signature black, 24k gold & rose",
    theme: {
      preset: "royal-obsidian",
      heroBg: "#0A0A0C",
      primaryColor: "#D4AF37",
      accentColor: "#E56B91",
      textColor: "#FAF9F6",
    },
  },
  {
    id: "champagne-ivory",
    name: "Champagne Ivory",
    subtitle: "Warm espresso & champagne gold",
    theme: {
      preset: "champagne-ivory",
      heroBg: "#1C1814",
      primaryColor: "#E5C378",
      accentColor: "#D4AF37",
      textColor: "#FAF9F6",
    },
  },
  {
    id: "blush-rose",
    name: "Blush Rose & Gold",
    subtitle: "Deep plum-rose with radiant pink",
    theme: {
      preset: "blush-rose",
      heroBg: "#1F0E14",
      primaryColor: "#D4AF37",
      accentColor: "#F472B6",
      textColor: "#FAF9F6",
    },
  },
  {
    id: "midnight-navy",
    name: "Midnight Navy",
    subtitle: "Celestial navy, gold & sapphire",
    theme: {
      preset: "midnight-navy",
      heroBg: "#080E1A",
      primaryColor: "#F3D078",
      accentColor: "#38BDF8",
      textColor: "#FAF9F6",
    },
  },
  {
    id: "glass",
    name: "Glass",
    subtitle: "Pure frosted crystal glass & liquid gold",
    theme: {
      preset: "glass",
      heroBg: "#0B0E14",
      primaryColor: "#D4AF37",
      accentColor: "#F472B6",
      textColor: "#FFFFFF",
    },
  },
];

function ImageUploadField({
  label,
  value,
  onChange,
  onUploaded,
  onError,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onUploaded: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    onError("");
    try {
      const url = await uploadImageToCloudinary(file, "smshoes/cms");
      onChange(url);
      onUploaded(`${label} uploaded to Cloudinary.`);
    } catch (caught) {
      onError(
        caught instanceof Error ? caught.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <div
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3.5 transition-colors hover:border-[#D4AF37]"
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
          className="hidden"
        />
        {uploading ? (
          <div className="flex items-center gap-2 py-2 text-xs font-semibold text-slate-600">
            <Loader2 size={18} className="animate-spin text-[#D4AF37]" />
            Uploading to Cloudinary...
          </div>
        ) : value ? (
          <>
            <img
              src={value}
              alt={label}
              className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-xs"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-emerald-700">
                Image Active
              </p>
              <p className="truncate text-[11px] text-slate-500">{value}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#D4AF37]">
                Click to upload replacement
              </p>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5 py-2 text-xs font-medium text-slate-600">
            <ImagePlus size={18} className="text-[#D4AF37]" />
            <span>Click to upload photo via Cloudinary</span>
          </div>
        )}
      </div>
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Or paste HTTPS image URL..."
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#D4AF37]"
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [activeTab, setActiveTab] = useState<CmsTab>("home");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const campaign = settings.campaign ?? DEFAULT_SITE_SETTINGS.campaign!;
  const shop = settings.shop ?? DEFAULT_SITE_SETTINGS.shop!;
  const contact = settings.contact ?? DEFAULT_SITE_SETTINGS.contact!;
  const testimonials =
    settings.testimonials ?? DEFAULT_SITE_SETTINGS.testimonials!;
  const deliveryHubs =
    settings.deliveryHubs ?? DEFAULT_SITE_SETTINGS.deliveryHubs!;
  const theme = settings.theme ?? DEFAULT_SITE_SETTINGS.theme!;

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
    field: "accountName" | "accountNumber" | "instructions",
    value: string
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

  function addTestimonial() {
    const newReview: TestimonialItem = {
      id: `rev-${Date.now().toString(36)}`,
      name: "New Client",
      city: "Jigjiga",
      quote: "Exquisite craftsmanship and fast delivery.",
      rating: 5,
    };
    setSettings((prev) => ({
      ...prev,
      testimonials: [
        ...(prev.testimonials ?? DEFAULT_SITE_SETTINGS.testimonials!),
        newReview,
      ],
    }));
  }

  function updateTestimonial(
    id: string,
    field: keyof TestimonialItem,
    value: string | number
  ) {
    setSettings((prev) => ({
      ...prev,
      testimonials: (
        prev.testimonials ?? DEFAULT_SITE_SETTINGS.testimonials!
      ).map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  }

  function removeTestimonial(id: string) {
    setSettings((prev) => ({
      ...prev,
      testimonials: (
        prev.testimonials ?? DEFAULT_SITE_SETTINGS.testimonials!
      ).filter((item) => item.id !== id),
    }));
  }

  function updateHub(
    id: string,
    field: keyof DeliveryHubItem,
    value: string | boolean
  ) {
    setSettings((prev) => ({
      ...prev,
      deliveryHubs: (
        prev.deliveryHubs ?? DEFAULT_SITE_SETTINGS.deliveryHubs!
      ).map((hub) => (hub.id === id ? { ...hub, [field]: value } : hub)),
    }));
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateSiteSettings(settings);
      showToast("All storefront pages & content saved to Firestore.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Failed to save site settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center rounded-2xl border border-slate-200/80 bg-white p-16">
        <Loader2 size={28} className="animate-spin text-[#D4AF37]" />
        <p className="mt-3 text-sm text-slate-500">Loading Pages &amp; Content CMS...</p>
      </div>
    );
  }

  const ebirr = getAccount("ebirr");
  const kaafi = getAccount("kaafi");
  const cbe = getAccount("cbe");

  return (
    <div className="space-y-6 pb-20">
      {toast ? (
        <div className="fixed right-6 bottom-20 z-50 flex items-center gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0C] px-4 py-3 text-xs font-semibold text-[#FAF9F6] shadow-xl">
          <CheckCircle2 size={16} className="text-[#D4AF37]" />
          {toast}
        </div>
      ) : null}

      {/* Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
          Storefront CMS
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#0A0A0C] sm:text-4xl">
          Pages &amp; Content
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Control every section of Home, Shop &amp; Offers, About Us, and
          Contact &amp; Atelier in real time.
        </p>

        {/* 4 Luxury Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#0A0A0C] text-[#D4AF37] shadow-sm"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#D4AF37]"
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      <form id="smshoes-cms-form" onSubmit={handleSave} className="space-y-6">
        {/* TAB 1: HOME PAGE */}
        {activeTab === "home" ? (
          <div className="space-y-6">
            {/* Hero Section Editor */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Hero Presentation
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Hero Headline
                  </span>
                  <input
                    type="text"
                    value={settings.hero.title}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, title: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Hero Badge Text
                  </span>
                  <input
                    type="text"
                    value={settings.hero.badgeText ?? settings.hero.badge}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        hero: {
                          ...prev.hero,
                          badge: e.target.value,
                          badgeText: e.target.value,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Hero Subtitle
                </span>
                <textarea
                  rows={2}
                  value={settings.hero.subtitle}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, subtitle: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="block sm:max-w-xs">
                <span className="text-xs font-semibold text-slate-700">
                  Primary CTA Button Text
                </span>
                <input
                  type="text"
                  value={
                    settings.hero.primaryCtaText ?? settings.hero.primaryCta
                  }
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        primaryCta: e.target.value,
                        primaryCtaText: e.target.value,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>

              <ImageUploadField
                label="Hero Shoe Image"
                value={settings.hero.imageUrl}
                onChange={(url) =>
                  setSettings((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, imageUrl: url },
                  }))
                }
                onUploaded={showToast}
                onError={setError}
              />
            </section>

            {/* Campaign Section Editor */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Exclusive Atelier Campaign
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Campaign Title
                  </span>
                  <input
                    type="text"
                    value={campaign.title}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        campaign: { ...campaign, title: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Campaign Badge
                  </span>
                  <input
                    type="text"
                    value={campaign.badge}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        campaign: { ...campaign, badge: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Campaign Story
                </span>
                <textarea
                  rows={2}
                  value={campaign.story ?? campaign.subtitle}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      campaign: {
                        ...campaign,
                        subtitle: e.target.value,
                        story: e.target.value,
                      },
                    }))
                  }
                  placeholder="Leave blank to hide campaign story on the storefront"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>

              <ImageUploadField
                label="Campaign Feature Image"
                value={campaign.imageUrl}
                onChange={(url) =>
                  setSettings((prev) => ({
                    ...prev,
                    campaign: { ...campaign, imageUrl: url },
                  }))
                }
                onUploaded={showToast}
                onError={setError}
              />
            </section>

            {/* Testimonials Manager */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                    Client Testimonials
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage customer reviews shown on the homepage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTestimonial}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0C] px-4 py-2 text-xs font-semibold text-[#D4AF37]"
                >
                  <Plus size={14} />
                  Add Review
                </button>
              </div>

              <div className="space-y-4">
                {testimonials.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={review.name}
                        onChange={(e) =>
                          updateTestimonial(review.id, "name", e.target.value)
                        }
                        placeholder="Client Name"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                      />
                      <input
                        type="text"
                        value={review.city}
                        onChange={(e) =>
                          updateTestimonial(review.id, "city", e.target.value)
                        }
                        placeholder="City"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={review.rating}
                          onChange={(e) =>
                            updateTestimonial(
                              review.id,
                              "rating",
                              Number(e.target.value)
                            )
                          }
                          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                        >
                          {[5, 4, 3].map((r) => (
                            <option key={r} value={r}>
                              {r} Stars
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => removeTestimonial(review.id)}
                          aria-label="Delete review"
                          className="grid h-9 w-9 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={review.quote}
                      onChange={(e) =>
                        updateTestimonial(review.id, "quote", e.target.value)
                      }
                      placeholder="Review quote..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* TAB 2: SHOP & OFFERS */}
        {activeTab === "shop" ? (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Announcement &amp; Delivery Rules
              </h2>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Top Announcement Bar Text
                </span>
                <input
                  type="text"
                  value={shop.announcementText}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      shop: { ...shop, announcementText: e.target.value },
                      promoBanner: {
                        ...prev.promoBanner,
                        enabled: Boolean(e.target.value.trim()),
                        text: e.target.value,
                      },
                    }))
                  }
                  placeholder="BISHAARO BISHAARO..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Free Delivery Threshold (ETB)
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

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Standard Delivery Fee (ETB)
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
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Express Delivery Hubs
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {deliveryHubs.map((hub) => (
                  <div
                    key={hub.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <input
                        type="text"
                        value={hub.city}
                        onChange={(e) =>
                          updateHub(hub.id, "city", e.target.value)
                        }
                        className="w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold outline-none focus:border-[#D4AF37]"
                      />
                      <input
                        type="checkbox"
                        checked={hub.active}
                        onChange={(e) =>
                          updateHub(hub.id, "active", e.target.checked)
                        }
                        className="size-4 accent-[#D4AF37]"
                      />
                    </div>
                    <input
                      type="text"
                      value={hub.timeline}
                      onChange={(e) =>
                        updateHub(hub.id, "timeline", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* TAB 3: ABOUT US */}
        {activeTab === "about" ? (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
              About SM SHOES
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Section Badge
                </span>
                <input
                  type="text"
                  value={settings.about.badge ?? "Our Heritage"}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      about: { ...prev.about, badge: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  About Headline
                </span>
                <input
                  type="text"
                  value={settings.about.title}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      about: { ...prev.about, title: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Brand Story
              </span>
              <textarea
                rows={4}
                value={settings.about.story}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    about: { ...prev.about, story: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
              />
            </label>

            <ImageUploadField
              label="About Us Feature Photo"
              value={settings.about.imageUrl}
              onChange={(url) =>
                setSettings((prev) => ({
                  ...prev,
                  about: { ...prev.about, imageUrl: url },
                }))
              }
              onUploaded={showToast}
              onError={setError}
            />
          </section>
        ) : null}

        {/* TAB 4: CONTACT & ATELIER */}
        {activeTab === "contact" ? (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Brand &amp; Atelier Contact
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Brand Name
                  </span>
                  <input
                    type="text"
                    value={settings.brandName}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        brandName: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Slogan
                  </span>
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        tagline: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
              </div>

              {/* Logo Frame & Background Manager */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Logo Frame &amp; Background
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Applies across Storefront Header, Footer, Admin Sidebar
                      &amp; Login.
                    </p>
                  </div>
                  <BrandLogo
                    logoBgStyle={settings.logoBgStyle ?? "obsidian"}
                    logoCustomBg={settings.logoCustomBg ?? "#0A0A0C"}
                    size="sm"
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-5">
                  {(
                    [
                      {
                        id: "obsidian",
                        label: "Dark Obsidian Tile",
                        hint: "#0A0A0C + Gold",
                      },
                      {
                        id: "glass",
                        label: "Crystal Glass Tile",
                        hint: "Frosted + Gold",
                      },
                      {
                        id: "white",
                        label: "Pure White Tile",
                        hint: "#FFFFFF + Gold",
                      },
                      {
                        id: "transparent",
                        label: "Transparent",
                        hint: "No box",
                      },
                      {
                        id: "custom",
                        label: "Custom Color",
                        hint: settings.logoCustomBg ?? "#0A0A0C",
                      },
                    ] as { id: LogoBgStyle; label: string; hint: string }[]
                  ).map((opt) => {
                    const active = (settings.logoBgStyle ?? "obsidian") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            logoBgStyle: opt.id,
                          }))
                        }
                        className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                          active
                            ? "border-[#D4AF37] bg-white ring-2 ring-[#D4AF37]/30 shadow-xs"
                            : "border-slate-200 bg-white/70 hover:border-[#D4AF37]/50"
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#0A0A0C]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {opt.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {(settings.logoBgStyle ?? "obsidian") === "custom" ? (
                  <label className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Pick Custom Logo Background
                    </span>
                    <input
                      type="color"
                      value={settings.logoCustomBg ?? "#0A0A0C"}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          logoCustomBg: e.target.value,
                        }))
                      }
                      className="h-8 w-10 cursor-pointer rounded border border-slate-200 p-0.5"
                    />
                    <span className="font-mono text-xs text-slate-500">
                      {settings.logoCustomBg ?? "#0A0A0C"}
                    </span>
                  </label>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    WhatsApp Number
                  </span>
                  <input
                    type="tel"
                    value={contact.whatsappNumber}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        whatsappNumber: e.target.value,
                        contact: {
                          ...contact,
                          whatsappNumber: e.target.value,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Phone Number
                  </span>
                  <input
                    type="tel"
                    value={contact.phone}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        phone: e.target.value,
                        contact: { ...contact, phone: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Atelier Address
                  </span>
                  <input
                    type="text"
                    value={contact.atelierAddress}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        address: e.target.value,
                        contact: { ...contact, atelierAddress: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Working Hours
                  </span>
                  <input
                    type="text"
                    value={contact.workingHours}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        contact: { ...contact, workingHours: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
              </div>
            </section>

            {/* Logo Frame & Background Manager */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                    Logo Frame &amp; Background
                  </h2>
                  <p className="text-xs text-slate-500">
                    Customize the SM SHOES logo container across Storefront
                    Header, Footer, Admin Sidebar &amp; Login.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-100 p-3">
                  <BrandLogo
                    logoBgStyle={settings.logoBgStyle ?? "obsidian"}
                    logoCustomBg={settings.logoCustomBg ?? "#0A0A0C"}
                    size="md"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    {
                      id: "obsidian",
                      label: "Dark Obsidian Tile",
                      desc: "#0A0A0C + Gold border",
                    },
                    {
                      id: "glass",
                      label: "Crystal Glass Tile",
                      desc: "Frosted translucent",
                    },
                    {
                      id: "white",
                      label: "Pure White Tile",
                      desc: "#FFFFFF + Gold shadow",
                    },
                    {
                      id: "transparent",
                      label: "Transparent",
                      desc: "Natural, zero box",
                    },
                    {
                      id: "custom",
                      label: "Custom Color",
                      desc: "Pick any tile color",
                    },
                  ] as const
                ).map((opt) => {
                  const selected =
                    (settings.logoBgStyle ?? "obsidian") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          logoBgStyle: opt.id as LogoBgStyle,
                        }))
                      }
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        selected
                          ? "border-[#D4AF37] bg-[#FAF9F6] ring-2 ring-[#D4AF37]/30"
                          : "border-slate-200 bg-white hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#0A0A0C]">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {(settings.logoBgStyle ?? "obsidian") === "custom" ? (
                <label className="flex max-w-xs items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700">
                      Custom Logo Background
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {settings.logoCustomBg || "#0A0A0C"}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={settings.logoCustomBg || "#0A0A0C"}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        logoCustomBg: e.target.value,
                      }))
                    }
                    className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                  />
                </label>
              ) : null}
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Payment Accounts
              </h2>
              <div className="grid gap-5 md:grid-cols-3">
                {[
                  { title: "E-birr Account", method: "ebirr" as const, data: ebirr },
                  { title: "Kaafi Account", method: "kaafi" as const, data: kaafi },
                  { title: "CBE Bank Account", method: "cbe" as const, data: cbe },
                ].map((item) => (
                  <div
                    key={item.method}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                      {item.title}
                    </p>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">
                        Account Name / Branch
                      </span>
                      <input
                        type="text"
                        value={item.data.accountName}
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
                        value={item.data.accountNumber}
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
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* TAB 5: THEME & COLORS */}
        {activeTab === "theme" ? (
          <div className="space-y-6">
            {/* 4 Luxury Preset Switches */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                  Luxury Theme Presets
                </h2>
                <p className="text-xs text-slate-500">
                  Switch your storefront palette in 1 click or customize colors
                  below.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {THEME_PRESETS.map((preset) => {
                  const selected = theme.preset === preset.id;
                  const dotOne =
                    preset.id === "glass" ? "#E0E7FF" : preset.theme.heroBg;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          theme: preset.theme,
                        }))
                      }
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? "border-[#D4AF37] bg-[#FAF9F6] ring-2 ring-[#D4AF37]/30 shadow-sm"
                          : "border-slate-200 bg-white hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: dotOne }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.theme.primaryColor }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.theme.accentColor }}
                        />
                      </div>
                      <div className="mt-3">
                        <p className="font-display text-lg font-semibold text-[#0A0A0C]">
                          {preset.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {preset.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Custom Color Pickers */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                Custom Color Pickers
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700">
                      Hero Background
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {theme.heroBg}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={theme.heroBg}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        theme: {
                          ...theme,
                          preset: "custom",
                          heroBg: e.target.value,
                        },
                      }))
                    }
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                  />
                </label>

                <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700">
                      Primary Brand / Button
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {theme.primaryColor}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={theme.primaryColor}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        theme: {
                          ...theme,
                          preset: "custom",
                          primaryColor: e.target.value,
                        },
                      }))
                    }
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                  />
                </label>

                <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700">
                      Badge &amp; Accent
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {theme.accentColor}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={theme.accentColor}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        theme: {
                          ...theme,
                          preset: "custom",
                          accentColor: e.target.value,
                        },
                      }))
                    }
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                  />
                </label>
              </div>
            </section>

            {/* Live Preview Card */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Live Storefront Hero Preview
              </p>
              <div
                className="rounded-3xl border p-6 sm:p-8"
                style={{
                  backgroundColor: theme.heroBg,
                  borderColor: `${theme.primaryColor}66`,
                  color: theme.textColor,
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-widest"
                    style={{
                      borderColor: `${theme.primaryColor}66`,
                      color: theme.primaryColor,
                    }}
                  >
                    <Sparkles size={12} />
                    Royal Signature Atelier
                  </span>
                  <span
                    className="rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    Featured Edition
                  </span>
                </div>

                <h3 className="mt-4 font-display text-3xl font-semibold">
                  Quiet Luxury{" "}
                  <span style={{ color: theme.primaryColor }}>
                    For Her Steps
                  </span>
                </h3>
                <p className="mt-2 max-w-lg text-xs text-white/75">
                  Previewing your live Hero background, primary CTA button, and
                  highlight badge colors before publishing.
                </p>
                <span
                  className="mt-4 inline-flex items-center rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0A0A0C]"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Explore Collection →
                </span>
              </div>
            </section>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
          >
            {error}
          </p>
        ) : null}
      </form>

      {/* Sticky Save Changes Bar */}
      <div className="fixed right-6 bottom-6 z-40">
        <button
          type="submit"
          form="smshoes-cms-form"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F5E6B3] to-[#D4AF37] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-[#0A0A0C] shadow-2xl transition-transform hover:scale-[1.03] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
