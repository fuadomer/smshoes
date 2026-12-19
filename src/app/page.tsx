"use client";

import { CartDrawer } from "@/components/store/CartDrawer";
import { useCart } from "@/components/store/CartProvider";
import { Header } from "@/components/store/Header";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { db } from "@/lib/firebase";
import { DEFAULT_SITE_SETTINGS, SETTINGS_DOC_ID } from "@/lib/services/settings";
import { buildWhatsAppUrl, formatPrice } from "@/lib/utils";
import type { Category, Product, SiteSettings } from "@/types";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import {
  ArrowRight,
  Award,
  Check,
  CreditCard,
  Headphones,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop";

const CAMPAIGN_IMAGE =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop";

const CAMPAIGN_WHATSAPP_URL =
  "https://wa.me/251911000000?text=Hello%20SM%20SHOES,%20I%20would%20like%20to%20order%20from%20The%20Royal%20Signature%20Collection";

const CATEGORY_LUXURY_OVERRIDES: Record<
  string,
  { subtitle: string; imageUrl: string }
> = {
  heels: {
    subtitle: "Sculpted stilettos & evening platforms",
    imageUrl:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  },
  flats: {
    subtitle: "Pointed-toe satin flats & luxury mules",
    imageUrl:
      "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
  },
  sandals: {
    subtitle: "Strappy evening sandals & open silhouettes",
    imageUrl:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  },
  evening: {
    subtitle: "Sparkling crystal bridal stilettos",
    imageUrl:
      "https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=1200&auto=format&fit=crop",
  },
};

const PRODUCT_LUXURY_IMAGES: Record<string, string> = {
  "champagne-crystal-stiletto":
    "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
  "midnight-velvet-pump":
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  "rose-strap-sandal":
    "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?q=80&w=1200&auto=format&fit=crop",
  "prod-rose-strap-sandal":
    "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?q=80&w=1200&auto=format&fit=crop",
  "gilded-evening-mule":
    "https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=1200&auto=format&fit=crop",
  "champagne-mule":
    "https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=1200&auto=format&fit=crop",
  "pearl-bridal-slingback":
    "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=1200&auto=format&fit=crop",
  "silk-evening-slingback":
    "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=1200&auto=format&fit=crop",
  "obsidian-stiletto":
    "https://images.unsplash.com/photo-1551489186-ccb95a1ea6a3?q=80&w=1200&auto=format&fit=crop",
  "prod-obsidian-stiletto":
    "https://images.unsplash.com/photo-1551489186-ccb95a1ea6a3?q=80&w=1200&auto=format&fit=crop",
  "midnight-court-heel":
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  "pearl-ballet-flat":
    "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
};

function resolveLuxuryProductImage(product: Product): string {
  const uploaded = product.images?.[0]?.trim();
  if (uploaded) return uploaded;
  const bySlug = PRODUCT_LUXURY_IMAGES[(product.slug || "").toLowerCase()];
  if (bySlug) return bySlug;
  const byId = PRODUCT_LUXURY_IMAGES[(product.id || "").toLowerCase()];
  if (byId) return byId;
  const catKey = (product.categoryName || "").toLowerCase();
  if (CATEGORY_LUXURY_OVERRIDES[catKey]) {
    return CATEGORY_LUXURY_OVERRIDES[catKey].imageUrl;
  }
  return HERO_IMAGE;
}

function resolveProductImages(product: Product): string[] {
  const uploaded = (product.images ?? [])
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter(Boolean);
  if (uploaded.length > 0) return uploaded;
  return [resolveLuxuryProductImage(product)];
}

function toTimestampMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === "object") {
    const maybeTs = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === "function") {
      return maybeTs.toDate().getTime();
    }
    if (typeof maybeTs.seconds === "number") {
      return maybeTs.seconds * 1000;
    }
  }
  return 0;
}

function matchesProductCategory(product: Product, targetSlug: string): boolean {
  const normalizedTarget = targetSlug.toLowerCase();
  if (normalizedTarget === "all") return true;
  const catName = (product.categoryName || "").toLowerCase();
  const catId = (product.categoryId || "").toLowerCase().replace(/^cat-/, "");
  return catName === normalizedTarget || catId === normalizedTarget;
}

const SAMPLE_CATEGORIES = [
  {
    id: "heels",
    name: "Heels",
    slug: "heels",
    subtitle: CATEGORY_LUXURY_OVERRIDES.heels.subtitle,
    imageUrl: CATEGORY_LUXURY_OVERRIDES.heels.imageUrl,
  },
  {
    id: "flats",
    name: "Flats",
    slug: "flats",
    subtitle: CATEGORY_LUXURY_OVERRIDES.flats.subtitle,
    imageUrl: CATEGORY_LUXURY_OVERRIDES.flats.imageUrl,
  },
  {
    id: "sandals",
    name: "Sandals",
    slug: "sandals",
    subtitle: CATEGORY_LUXURY_OVERRIDES.sandals.subtitle,
    imageUrl: CATEGORY_LUXURY_OVERRIDES.sandals.imageUrl,
  },
  {
    id: "evening",
    name: "Evening",
    slug: "evening",
    subtitle: CATEGORY_LUXURY_OVERRIDES.evening.subtitle,
    imageUrl: CATEGORY_LUXURY_OVERRIDES.evening.imageUrl,
  },
];

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "sample-1",
    name: "Champagne Crystal Stiletto",
    slug: "champagne-crystal-stiletto",
    description:
      "Radiant champagne stiletto finished with hand-set crystal detailing and cushioned leather insole.",
    price: 4800,
    compareAtPrice: 5400,
    currency: "ETB",
    categoryId: "heels",
    categoryName: "Heels",
    images: [
      "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["37", "38", "39", "40"],
    colors: [{ name: "Champagne Gold", hex: "#D4AF37" }],
    stock: 12,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sample-2",
    name: "Midnight Velvet Pump",
    slug: "midnight-velvet-pump",
    description:
      "Sculpted luxury stiletto crafted in plush velvet with a sleek pointed silhouette.",
    price: 4500,
    compareAtPrice: 5100,
    currency: "ETB",
    categoryId: "heels",
    categoryName: "Heels",
    images: [
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["37", "38", "39", "40"],
    colors: [{ name: "Midnight Velvet", hex: "#0A0A0C" }],
    stock: 10,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "sample-3",
    name: "Rose Strap Sandal",
    slug: "rose-strap-sandal",
    description:
      "Delicate blush-rose strappy heeled sandal offering effortless grace from sunset to gala.",
    price: 3400,
    compareAtPrice: 3900,
    currency: "ETB",
    categoryId: "sandals",
    categoryName: "Sandals",
    images: [
      "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    colors: [{ name: "Blush Rose", hex: "#E56B91" }],
    stock: 9,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: "2026-01-03T00:00:00.000Z",
    updatedAt: "2026-01-03T00:00:00.000Z",
  },
  {
    id: "sample-4",
    name: "Gilded Evening Mule",
    slug: "gilded-evening-mule",
    description:
      "Refined open-back evening mule accented with brushed gold hardware for all-night comfort.",
    price: 4600,
    compareAtPrice: null,
    currency: "ETB",
    categoryId: "evening",
    categoryName: "Evening",
    images: [
      "https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["37", "38", "39", "40"],
    colors: [{ name: "Gilded Gold", hex: "#D4AF37" }],
    stock: 11,
    isFeatured: true,
    isNewArrival: false,
    isActive: true,
    createdAt: "2026-01-04T00:00:00.000Z",
    updatedAt: "2026-01-04T00:00:00.000Z",
  },
  {
    id: "sample-5",
    name: "Pearl Bridal Slingback",
    slug: "pearl-bridal-slingback",
    description:
      "Luminous pearl-toned slingback heel designed for brides, celebrations, and royal evenings.",
    price: 5400,
    compareAtPrice: 5900,
    currency: "ETB",
    categoryId: "evening",
    categoryName: "Evening",
    images: [
      "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["37", "38", "39", "40"],
    colors: [{ name: "Pearl Ivory", hex: "#FAF9F6" }],
    stock: 7,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: "2026-01-05T00:00:00.000Z",
    updatedAt: "2026-01-05T00:00:00.000Z",
  },
  {
    id: "sample-6",
    name: "Obsidian Stiletto",
    slug: "obsidian-stiletto",
    description:
      "Timeless obsidian black stiletto court pump engineered for executive poise and evening sophistication.",
    price: 4800,
    compareAtPrice: 5500,
    currency: "ETB",
    categoryId: "heels",
    categoryName: "Heels",
    images: [
      "https://images.unsplash.com/photo-1551489186-ccb95a1ea6a3?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["37", "38", "39", "40"],
    colors: [{ name: "Obsidian Black", hex: "#0A0A0C" }],
    stock: 14,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: "2026-01-06T00:00:00.000Z",
    updatedAt: "2026-01-06T00:00:00.000Z",
  },
];

const TRUST_BADGES = [
  {
    icon: Truck,
    title: "Fast Delivery across Ethiopia",
    subtitle: "Free in-town delivery over 3,000 ETB",
  },
  {
    icon: Award,
    title: "100% Genuine Quality",
    subtitle: "Curated luxury materials & comfort",
  },
  {
    icon: CreditCard,
    title: "Easy Payment",
    subtitle: "Pay via E-birr, Kaafi, CBE, or Cash",
  },
  {
    icon: Headphones,
    title: "24/7 WhatsApp Support",
    subtitle: "Personal sizing & styling concierge",
  },
];

const TESTIMONIALS = [
  {
    name: "Amina Mohamed",
    city: "Jigjiga",
    quote:
      "The Champagne Crystal Stiletto arrived the same afternoon in a gorgeous gold-stamped box. The comfort and finish feel truly couture.",
  },
  {
    name: "Sara Tadesse",
    city: "Hargeisa",
    quote:
      "Paying via CBE and confirming on WhatsApp took less than two minutes. My go-to boutique for wedding and evening shoes.",
  },
  {
    name: "Fardowsa Ali",
    city: "Dire Dawa",
    quote:
      "SM SHOES never misses on sizing. The Pearl Bridal Slingback is breathtaking in person—soft leather and timeless style.",
  },
];

const DELIVERY_HUBS = [
  { city: "Jigjiga", eta: "Same-Day Concierge Delivery" },
  { city: "Dire Dawa", eta: "24h Express Delivery" },
  { city: "Hargeisa", eta: "24–48h Cross-Border Delivery" },
];

function ProductCard({
  product,
  whatsappNumber,
  currency,
  primaryColor,
  accentColor,
  isGlass,
}: {
  product: Product;
  whatsappNumber: string;
  currency: string;
  primaryColor: string;
  accentColor: string;
  isGlass?: boolean;
}) {
  const { addToCart } = useCart();
  const sizes =
    product.sizes && product.sizes.length > 0
      ? product.sizes
      : ["37", "38", "39", "40"];
  const [selectedSize, setSelectedSize] = useState(sizes[0]);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [quickOrderFeedback, setQuickOrderFeedback] = useState(false);
  const selectedColor = product.colors?.[0]?.name || "Signature";

  const galleryImages = useMemo(
    () => resolveProductImages(product),
    [product]
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setActiveImageIndex(0);
    setFailedImages({});
  }, [product.id, galleryImages.length]);

  // Auto-cycle angles smoothly on hover when multiple photos exist
  useEffect(() => {
    if (!isHovered || galleryImages.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [isHovered, galleryImages.length]);

  const quickWhatsAppUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hello SM SHOES! I want to order:\n• *${product.name}*\n• Size: ${selectedSize}\n• Color: ${selectedColor}\n• Price: ${formatPrice(product.price, currency)}`
  );

  function handleAddToCart() {
    addToCart(product, selectedSize, selectedColor, 1);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1500);
  }

  function handleQuickOrder() {
    setQuickOrderFeedback(true);
    window.setTimeout(() => setQuickOrderFeedback(false), 1500);
  }

  function handleMouseEnter() {
    setIsHovered(true);
    if (galleryImages.length > 1) {
      setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
    }
  }

  function handleMouseLeave() {
    setIsHovered(false);
  }

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-3xl border border-[#0A0A0C]/10 bg-white shadow-xs transform transition-all duration-700 ease-out hover:-translate-y-2 hover:border-[#D4AF37]/60 hover:shadow-2xl hover:shadow-[#D4AF37]/20 ${
        isGlass
          ? "backdrop-blur-md hover:bg-white/90 hover:border-white/70 hover:shadow-[0_20px_50px_rgba(212,175,55,0.28)]"
          : ""
      }`}
    >
      {/* Multi-Image Carousel */}
      <div
        className="relative aspect-[4/4.3] overflow-hidden bg-[#FAF9F6]"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {galleryImages.map((src, idx) => (
          <img
            key={`${product.id}-img-${idx}`}
            src={failedImages[idx] ? HERO_IMAGE : src}
            alt={`${product.name}${galleryImages.length > 1 ? ` - view ${idx + 1}` : ""}`}
            onError={() =>
              setFailedImages((prev) =>
                prev[idx] ? prev : { ...prev, [idx]: true }
              )
            }
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-105 ${
              idx === activeImageIndex
                ? "z-10 opacity-100"
                : "pointer-events-none z-0 opacity-0"
            }`}
          />
        ))}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-transparent via-[#D4AF37]/20 to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        />
        <div className="absolute top-3.5 left-3.5 z-20 flex flex-wrap gap-1.5">
          {product.isNewArrival ? (
            <span
              style={{ color: primaryColor }}
              className="rounded-full bg-[#0A0A0C]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] backdrop-blur-xs"
            >
              New Arrival
            </span>
          ) : null}
          {product.isFeatured ? (
            <span
              style={{ backgroundColor: accentColor }}
              className="rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white"
            >
              Featured
            </span>
          ) : null}
        </div>

        {/* Angle counter badge for multi-photo shoes */}
        {galleryImages.length > 1 ? (
          <span className="absolute top-3.5 right-3.5 z-20 rounded-full bg-[#0A0A0C]/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#F5E6B3] backdrop-blur-xs">
            {activeImageIndex + 1}/{galleryImages.length}
          </span>
        ) : null}

        {/* Interactive thumbnail dots */}
        {galleryImages.length > 1 ? (
          <div
            className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#0A0A0C]/50 px-2.5 py-1.5 backdrop-blur-sm"
            role="tablist"
            aria-label={`${product.name} photos`}
          >
            {galleryImages.map((_, idx) => (
              <button
                key={`${product.id}-dot-${idx}`}
                type="button"
                role="tab"
                aria-selected={idx === activeImageIndex}
                aria-label={`Show photo ${idx + 1} of ${product.name}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveImageIndex(idx);
                }}
                onMouseEnter={() => setActiveImageIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeImageIndex
                    ? "w-5 bg-[#D4AF37] shadow-[0_0_8px_rgba(212,175,55,0.8)]"
                    : "w-2 bg-white/75 hover:bg-white"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col p-5">
        <p
          style={{ color: accentColor }}
          className="text-[11px] font-semibold uppercase tracking-[0.22em]"
        >
          {product.categoryName || "Luxury Collection"}
        </p>

        <h3 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-[#0A0A0C]">
          {product.name}
        </h3>

        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="text-lg font-bold text-[#0A0A0C]">
            {formatPrice(product.price, currency)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price ? (
            <span className="text-xs text-[#0A0A0C]/40 line-through">
              {formatPrice(product.compareAtPrice, currency)}
            </span>
          ) : null}
        </div>

        {/* Sizes */}
        <div className="mt-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#0A0A0C]/50">
            Select Size
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`min-w-8 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                  selectedSize === size
                    ? "border-[#D4AF37] bg-[#0A0A0C] text-[#D4AF37]"
                    : "border-[#0A0A0C]/15 bg-[#FAF9F6] text-[#0A0A0C]/75 hover:border-[#D4AF37]/60"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A0A0C] px-3 py-2.5 text-xs font-semibold text-[#FAF9F6] transition-all active:scale-95 hover:bg-[#141418]"
          >
            {addedFeedback ? (
              <>
                <Check size={14} className="text-[#D4AF37]" />
                Added
              </>
            ) : (
              <>
                <ShoppingBag size={14} className="text-[#D4AF37]" />
                Add to Cart
              </>
            )}
          </button>

          <a
            href={quickWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleQuickOrder}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4AF37] bg-[#D4AF37]/12 px-3 py-2.5 text-xs font-semibold text-[#0A0A0C] transition-all active:scale-95 hover:bg-[#D4AF37]"
          >
            {quickOrderFeedback ? (
              <>
                <Check size={14} />
                Opening...
              </>
            ) : (
              <>
                <MessageCircle size={14} />
                Quick Order
              </>
            )}
          </a>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const { searchQuery, activeCategory, setActiveCategory } = useCart();
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    if (!db) return;

    const unsubSettings = onSnapshot(
      doc(db, "siteSettings", SETTINGS_DOC_ID),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data() as Partial<SiteSettings>;
        setSettings((prev) => ({
          ...DEFAULT_SITE_SETTINGS,
          ...prev,
          ...data,
          hero: { ...DEFAULT_SITE_SETTINGS.hero, ...(data.hero ?? {}) },
          campaign: {
            ...DEFAULT_SITE_SETTINGS.campaign!,
            ...(data.campaign ?? {}),
          },
          shop: { ...DEFAULT_SITE_SETTINGS.shop!, ...(data.shop ?? {}) },
          promoBanner: {
            ...DEFAULT_SITE_SETTINGS.promoBanner,
            ...(data.promoBanner ?? {}),
          },
          about: { ...DEFAULT_SITE_SETTINGS.about, ...(data.about ?? {}) },
          contact: {
            ...DEFAULT_SITE_SETTINGS.contact!,
            ...(data.contact ?? {}),
          },
          testimonials:
            data.testimonials ?? DEFAULT_SITE_SETTINGS.testimonials,
          deliveryHubs:
            data.deliveryHubs ?? DEFAULT_SITE_SETTINGS.deliveryHubs,
          theme: { ...DEFAULT_SITE_SETTINGS.theme!, ...(data.theme ?? {}) },
          paymentAccounts:
            data.paymentAccounts ?? DEFAULT_SITE_SETTINGS.paymentAccounts,
        }));
      },
      () => {
        // Keep default settings if listener fails
      }
    );

    const unsubCategories = onSnapshot(
      collection(db, "categories"),
      (snapshot) => {
        const liveCategories = snapshot.docs
          .map((entry) => {
            const raw = entry.data() as Omit<Category, "id">;
            const slugKey = (raw.slug || raw.name || "").toLowerCase();
            const stale =
              !raw.imageUrl ||
              raw.imageUrl.includes("photo-1595950653106") ||
              raw.imageUrl.includes("photo-1608256246200");
            const cleanUrl = stale
              ? CATEGORY_LUXURY_OVERRIDES[slugKey]?.imageUrl || HERO_IMAGE
              : raw.imageUrl;

            if (
              db &&
              raw.imageUrl &&
              (raw.imageUrl.includes("photo-1595950653106") ||
                raw.imageUrl.includes("photo-1608256246200"))
            ) {
              void updateDoc(doc(db, "categories", entry.id), {
                imageUrl: cleanUrl,
              }).catch(() => {});
            }

            return {
              id: entry.id,
              ...raw,
              imageUrl: cleanUrl,
            };
          })
          .filter((cat) => cat.isActive !== false)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        if (liveCategories.length > 0) {
          setCategories(liveCategories);
        }
      },
      () => {
        // Keep fallback categories if listener fails
      }
    );

    const unsubProducts = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        const liveProducts = snapshot.docs
          .map((entry) => ({
            id: entry.id,
            ...(entry.data() as Omit<Product, "id">),
          }))
          .filter((product) => product.isActive !== false)
          .sort(
            (a, b) =>
              toTimestampMillis(b.createdAt) - toTimestampMillis(a.createdAt)
          );

        if (liveProducts.length > 0) {
          setProducts(liveProducts);
        }
      },
      () => {
        // Keep fallback products if listener fails
      }
    );

    return () => {
      unsubSettings();
      unsubCategories();
      unsubProducts();
    };
  }, []);

  const displayCategories = useMemo(() => {
    const source =
      categories.length > 0
        ? categories.map((cat) => ({
            id: cat.id,
            name: cat.name,
            slug: (cat.slug || cat.name).toLowerCase(),
            subtitle: cat.description?.trim() || "",
            imageUrl: cat.imageUrl?.trim() || "",
          }))
        : SAMPLE_CATEGORIES;

    return source.map((cat) => {
      const slugKey = cat.slug.toLowerCase();
      const enforced = CATEGORY_LUXURY_OVERRIDES[slugKey];

      // Find the newest active product belonging to this category
      const matchingProduct = products.find(
        (product) =>
          product.isActive !== false &&
          ((product.categoryId || "") === cat.id ||
            matchesProductCategory(product, slugKey) ||
            (product.categoryName || "").toLowerCase() ===
              cat.name.toLowerCase()) &&
          Boolean(product.images?.[0]?.trim())
      );

      const hasStaleUrl =
        !cat.imageUrl ||
        cat.imageUrl.includes("photo-1595950653106") ||
        cat.imageUrl.includes("photo-1608256246200");

      const resolvedImage =
        matchingProduct?.images?.[0]?.trim() ||
        (!hasStaleUrl ? cat.imageUrl : "") ||
        enforced?.imageUrl ||
        HERO_IMAGE;

      return {
        id: cat.id,
        name: cat.name,
        slug: slugKey,
        subtitle:
          cat.subtitle ||
          enforced?.subtitle ||
          "Curated luxury women's silhouettes",
        imageUrl: resolvedImage,
      };
    });
  }, [categories, products]);

  // Ensure default category filter shows all shoes on initial storefront load
  useEffect(() => {
    setActiveCategory("all");
  }, [setActiveCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    for (const cat of displayCategories) {
      counts[cat.slug] = products.filter((product) =>
        matchesProductCategory(product, cat.slug)
      ).length;
    }
    return counts;
  }, [products, displayCategories]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const cat = (activeCategory || "all").toLowerCase();

    return products.filter((product) => {
      const catName = (product.categoryName || "").toLowerCase();
      const matchesCategory = matchesProductCategory(product, cat);

      const matchesSearch =
        !query ||
        (product.name || "").toLowerCase().includes(query) ||
        catName.includes(query) ||
        (product.description || "").toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [products, searchQuery, activeCategory]);

  const currency = settings.currency || "ETB";
  const isGlass =
    settings.theme?.preset === "glass" ||
    settings.theme?.preset === "glassmorphism";
  const heroBg = settings.theme?.heroBg || "#0A0A0C";
  const primaryColor = settings.theme?.primaryColor || "#D4AF37";
  const accentColor = settings.theme?.accentColor || "#E56B91";
  const textColor = settings.theme?.textColor || "#FAF9F6";
  const whatsappNumber =
    settings.contact?.whatsappNumber?.trim() ||
    settings.whatsappNumber?.trim() ||
    "251911000000";
  const freeThreshold =
    settings.shop?.freeDeliveryThreshold ||
    settings.freeDeliveryThreshold ||
    3000;
  const liveTestimonials =
    settings.testimonials && settings.testimonials.length > 0
      ? settings.testimonials
      : TESTIMONIALS.map((t, idx) => ({ ...t, id: `rev-${idx}`, rating: 5 }));
  const liveDeliveryHubs =
    settings.deliveryHubs && settings.deliveryHubs.length > 0
      ? settings.deliveryHubs.filter((h) => h.active)
      : DELIVERY_HUBS.map((h, idx) => ({
          id: `hub-${idx}`,
          city: h.city,
          timeline: h.eta,
          active: true,
        }));

  return (
    <div id="top" className="min-h-screen bg-[#FAF9F6] text-[#0A0A0C]">
      <Header settings={settings} />
      <CartDrawer settings={settings} />

      <main>
        {/* Hero Section */}
        <section
          style={{ backgroundColor: heroBg, color: textColor }}
          className="relative overflow-hidden"
        >
          {isGlass ? (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#D4AF37]/25 blur-3xl"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#F472B6]/20 blur-3xl"
              />
            </>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.18),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(229,107,145,0.12),transparent_45%)]" />
          )}

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
            <div className="space-y-6 lg:col-span-6">
              <div
                style={{
                  borderColor: `${primaryColor}66`,
                  color: primaryColor,
                }}
                className="inline-flex items-center gap-2 rounded-full border bg-white/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em]"
              >
                <Sparkles size={13} />
                {settings.hero?.badgeText ||
                  settings.hero?.badge ||
                  "Royal Signature Atelier"}
              </div>

              <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
                {settings.hero?.title || "Quiet Luxury For Her Steps"}
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
                {settings.hero?.subtitle ||
                  "Discover handcrafted women's heels, refined flats, and radiant evening silhouettes designed for elegance across Ethiopia and the Somali region."}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href="#collection"
                  onClick={() => setActiveCategory("all")}
                  style={isGlass ? undefined : { backgroundColor: primaryColor }}
                  className={
                    isGlass
                      ? "inline-flex items-center gap-2 rounded-full border border-white/30 bg-gradient-to-r from-[#D4AF37]/90 to-[#E56B91]/90 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-white shadow-xl backdrop-blur-md transition-all hover:scale-105"
                      : "inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-[#0A0A0C] shadow-lg transition-transform hover:scale-[1.02]"
                  }
                >
                  {settings.hero?.primaryCtaText ||
                    settings.hero?.primaryCta ||
                    "Explore Collection"}
                  <ArrowRight size={15} />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="group relative mx-auto max-w-lg animate-[float_6s_ease-in-out_infinite] before:pointer-events-none before:absolute before:-inset-2 before:animate-pulse before:rounded-[2.5rem] before:bg-gradient-to-r before:from-[#D4AF37]/30 before:via-[#E56B91]/20 before:to-[#D4AF37]/30 before:opacity-75 before:blur-xl">
                <div
                  className={
                    isGlass
                      ? "relative overflow-hidden rounded-[2rem] border border-white/20 bg-white/[0.05] p-2.5 shadow-2xl shadow-black/50 backdrop-blur-2xl"
                      : "relative overflow-hidden rounded-[2rem] border border-[#D4AF37]/40 bg-[#141418] p-2.5 shadow-2xl"
                  }
                >
                  <div className="relative aspect-[4/4.2] overflow-hidden rounded-[1.5rem]">
                    <img
                      src={settings.hero?.imageUrl || HERO_IMAGE}
                      alt="SM SHOES Luxury Women's Heels"
                      className="h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-108"
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmer_1.4s_ease-in-out]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Shop by Category */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                Curated Silhouettes
              </p>
              <h2 className="mt-2 font-display text-4xl font-semibold text-[#0A0A0C]">
                Shop by Category
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                document
                  .getElementById("collection")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0A0A0C]/65 underline decoration-[#D4AF37] underline-offset-4 hover:text-[#D4AF37]"
            >
              View All Shoes
            </button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {displayCategories.map((category) => (
              <a
                key={category.id}
                href="#collection"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveCategory(category.slug);
                  document
                    .getElementById("collection")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="group relative aspect-[4/4.6] overflow-hidden rounded-3xl border border-[#0A0A0C]/10 bg-[#0A0A0C]"
              >
                <img
                  src={category.imageUrl}
                  alt={category.name}
                  className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-110 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/20 to-transparent" />
                <div className="absolute right-5 bottom-5 left-5">
                  <h3 className="font-display text-3xl font-semibold text-white">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-xs text-white/80">
                    {category.subtitle}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Featured Shoes Grid */}
        <section
          id="collection"
          className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col items-start justify-between gap-4 border-b border-[#0A0A0C]/10 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#E56B91]">
                The Collection
              </p>
              <h2 className="mt-2 font-display text-4xl font-semibold text-[#0A0A0C]">
                Featured Luxury Shoes
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  activeCategory === "all"
                    ? "bg-[#0A0A0C] text-[#D4AF37]"
                    : "border border-[#0A0A0C]/15 bg-white text-[#0A0A0C]/70 hover:border-[#D4AF37]"
                }`}
              >
                All ({categoryCounts.all ?? products.length})
              </button>
              {displayCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.slug)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    activeCategory === cat.slug
                      ? "bg-[#0A0A0C] text-[#D4AF37]"
                      : "border border-[#0A0A0C]/15 bg-white text-[#0A0A0C]/70 hover:border-[#D4AF37]"
                  }`}
                >
                  {cat.name} ({categoryCounts[cat.slug] ?? 0})
                </button>
              ))}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="mt-12 rounded-3xl border border-[#0A0A0C]/10 bg-white p-12 text-center">
              <p className="font-display text-2xl text-[#0A0A0C]">
                No matching pairs found
              </p>
              <p className="mt-2 text-sm text-[#0A0A0C]/60">
                Try clearing your search filter or browsing all categories.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className="mt-5 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#0A0A0C]"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div
              key={`${activeCategory}-${searchQuery}`}
              className="mt-8 grid gap-6 transition-opacity duration-300 sm:grid-cols-2 lg:grid-cols-3"
            >
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  whatsappNumber={whatsappNumber}
                  currency={currency}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  isGlass={isGlass}
                />
              ))}
            </div>
          )}
        </section>

        {/* Exclusive Atelier Campaign / Advertisement */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div
            style={{
              backgroundColor: heroBg,
              borderColor: `${primaryColor}73`,
              color: textColor,
            }}
            className="relative overflow-hidden rounded-[2.25rem] border shadow-2xl"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(212,175,55,0.28),transparent_48%),radial-gradient(circle_at_85%_80%,rgba(229,107,145,0.16),transparent_45%),linear-gradient(120deg,rgba(212,175,55,0.06)_0%,transparent_55%)]"
            />

            {(() => {
              const campaignBadge = settings.campaign?.badge ?? "";
              const campaignTitle = settings.campaign?.title ?? "";
              const campaignStory =
                settings.campaign?.story ?? settings.campaign?.subtitle ?? "";

              return (
                <div className="relative grid items-center gap-8 p-7 sm:p-12 lg:grid-cols-12">
                  <div className="space-y-5 lg:col-span-7">
                    {campaignBadge.trim() ? (
                      <div
                        style={{ borderColor: `${primaryColor}80` }}
                        className="inline-flex items-center gap-2 rounded-full border bg-[#D4AF37]/15 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#F5E6B3]"
                      >
                        <span
                          style={{ backgroundColor: accentColor }}
                          className="h-2 w-2 animate-pulse rounded-full"
                        />
                        {campaignBadge}
                      </div>
                    ) : null}

                    <p
                      style={{ color: primaryColor }}
                      className="text-xs font-semibold uppercase tracking-[0.35em]"
                    >
                      Exclusive Atelier Campaign
                    </p>

                    {campaignTitle.trim() ? (
                      <h2 className="font-display text-3xl leading-[1.1] font-semibold sm:text-5xl">
                        {campaignTitle}
                      </h2>
                    ) : null}

                    {campaignStory.trim() ? (
                      <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                        {campaignStory}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <a
                        href={buildWhatsAppUrl(
                          whatsappNumber,
                          settings.campaign?.whatsappMessage ??
                            "Hello SM SHOES, I would like to inquire about your collection."
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ backgroundColor: primaryColor }}
                        className="inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0A0A0C] shadow-[0_0_25px_rgba(212,175,55,0.4)] transition-transform hover:scale-[1.03] animate-pulse"
                      >
                        <MessageCircle size={16} />
                        Inquire via WhatsApp VIP Concierge
                      </a>

                      {settings.promoBanner?.code ? (
                        <span className="rounded-full border border-[#D4AF37]/40 bg-white/5 px-4 py-2 font-mono text-xs text-[#F5E6B3]">
                          VIP Code: {settings.promoBanner.code}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="group relative overflow-hidden rounded-[1.75rem] border border-[#D4AF37]/40 bg-[#141418] p-2 shadow-2xl">
                      <div className="aspect-[4/4.2] overflow-hidden rounded-[1.35rem]">
                        <img
                          src={settings.campaign?.imageUrl || CAMPAIGN_IMAGE}
                          alt={campaignTitle || "SM SHOES Campaign"}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* About Us Section */}
        <section
          id="about"
          className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
        >
          <div className="grid items-center gap-8 rounded-3xl border border-[#D4AF37]/25 bg-white p-8 shadow-xs md:grid-cols-2 md:p-12">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                {settings.about?.badge || "Our Heritage"}
              </p>
              <h2 className="font-display text-4xl font-semibold text-[#0A0A0C]">
                {settings.about?.title || "About SM SHOES"}
              </h2>
              <p className="text-sm leading-relaxed text-[#0A0A0C]/70 sm:text-base">
                {settings.about?.story ||
                  "Born for the modern woman who appreciates refined silhouettes and effortless poise, SM SHOES curates luxury heels, flats, and evening footwear with attentive local delivery and seamless mobile payments."}
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#0A0A0C]/10">
              <img
                src={
                  settings.about?.imageUrl ||
                  "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=1200&auto=format&fit=crop"
                }
                alt="About SM SHOES"
                className="h-72 w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Customer Reviews / Testimonials (Clean Floating Row) */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#E56B91]">
              Client Love
            </p>
            <h2 className="mt-2 font-display text-4xl font-semibold text-[#0A0A0C]">
              Worn With Confidence
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {liveTestimonials.map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-3xl border border-[#D4AF37]/20 bg-white p-7 shadow-lg shadow-[#0A0A0C]/5 transition-transform duration-500 hover:-translate-y-1"
              >
                <div>
                  <div className="flex gap-1 text-[#D4AF37]">
                    {Array.from({ length: review.rating || 5 }).map(
                      (_, idx) => (
                        <Star key={idx} size={14} fill="currentColor" />
                      )
                    )}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#0A0A0C]/75">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-5 border-t border-[#0A0A0C]/10 pt-4">
                  <p className="font-display text-lg font-semibold text-[#0A0A0C]">
                    {review.name}
                  </p>
                  <p className="text-xs text-[#0A0A0C]/50">{review.city}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Nationwide Concierge & Express Delivery */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#FAF9F6] via-white to-[#FDF2F5]/50 p-6 shadow-xs sm:p-10">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-[#0A0A0C]/10 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                  Express Logistics
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#0A0A0C] sm:text-4xl">
                  Nationwide Concierge &amp; Express Delivery
                </h2>
              </div>
              <p className="text-xs font-medium text-[#0A0A0C]/60">
                Free in-town delivery on orders over{" "}
                {formatPrice(freeThreshold, currency)}
              </p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {liveDeliveryHubs.map((hub) => (
                <div
                  key={hub.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#0A0A0C]/10 bg-[#0A0A0C] px-4 py-3.5 text-[#FAF9F6] shadow-xs transition-transform hover:-translate-y-0.5"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                    <MapPin size={16} />
                  </span>
                  <div>
                    <p className="font-display text-lg font-semibold leading-tight text-white">
                      {hub.city}
                    </p>
                    <p className="text-[11px] font-medium text-[#F5E6B3]/85">
                      {hub.timeline}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* Trust Badges Strip (Above Footer) */}
        <section className="border-t border-[#D4AF37]/25 bg-gradient-to-r from-[#FAF9F6] via-white to-[#FAF9F6]">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
            {TRUST_BADGES.map((badge) => {
              const Icon = badge.icon;
              return (
                <div key={badge.title} className="flex items-start gap-3.5">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#D4AF37]/45 bg-[#0A0A0C] text-[#D4AF37] shadow-xs">
                    <Icon size={20} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#0A0A0C]">
                      {badge.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#0A0A0C]/60">
                      {badge.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer settings={settings} />
    </div>
  );
}

function Footer({ settings }: { settings?: SiteSettings }) {
  const rawWhatsapp =
    settings?.contact?.whatsappNumber?.trim() ||
    settings?.whatsappNumber?.trim() ||
    "+251 911 000 000";
  const rawPhone =
    settings?.contact?.phone?.trim() ||
    settings?.phone?.trim() ||
    "+251 911 000 000";
  const atelierAddress =
    settings?.contact?.atelierAddress?.trim() ||
    settings?.address?.trim() ||
    "Jigjiga & Dire Dawa Atelier";
  const whatsappUrl = buildWhatsAppUrl(
    rawWhatsapp,
    "Hello SM SHOES! I would like to inquire about your luxury women's footwear collection."
  );

  return (
    <footer
      id="contact"
      className="border-t border-[#D4AF37]/30 bg-[#0A0A0C] text-[#FAF9F6]"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-3">
            <BrandLogo
              logoBgStyle={settings?.logoBgStyle}
              logoCustomBg={settings?.logoCustomBg}
              size="sm"
            />
            <div>
              <p className="font-display text-lg font-semibold tracking-wider text-[#FAF9F6]">
                {settings?.brandName?.trim() || "SM SHOES"}
              </p>
              <p className="text-[11px] tracking-wide text-[#D4AF37]">
                {settings?.tagline?.trim() ||
                  "SM SHOES • Haute Parfumerie & Footwear"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-1.5 text-xs font-semibold text-[#F5E6B3] transition-colors hover:bg-[#D4AF37] hover:text-[#0A0A0C]"
            >
              <MessageCircle size={13} />
              WhatsApp Concierge
            </a>
            <a
              href={`tel:${rawPhone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/85 transition-colors hover:border-[#D4AF37]/50"
            >
              <Phone size={13} className="text-[#D4AF37]" />
              {rawPhone}
            </a>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/80">
              <MapPin size={13} className="text-[#D4AF37]" />
              {atelierAddress}
            </span>
          </div>
        </div>

        <div className="mt-4 border-t border-[#D4AF37]/15 pt-3 text-center text-[11px] text-[#D4AF37]/65">
          © SM SHOES. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
