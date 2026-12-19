import type { PaymentAccount, SiteSettings } from "@/types";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { requireDb } from "./firestore";

export const SETTINGS_DOC_ID = "general";

const paymentAccounts: PaymentAccount[] = [
  {
    method: "cash",
    label: "Cash on delivery",
    accountName: "",
    accountNumber: "",
    instructions: "Pay in cash when your order arrives.",
    enabled: true,
  },
  {
    method: "ebirr",
    label: "E-birr",
    accountName: "SM SHOES",
    accountNumber: "",
    instructions: "Send the total via E-birr and upload your payment proof.",
    enabled: true,
  },
  {
    method: "kaafi",
    label: "Kaafi",
    accountName: "SM SHOES",
    accountNumber: "",
    instructions: "Send the total via Kaafi and include the reference number.",
    enabled: true,
  },
  {
    method: "cbe",
    label: "CBE",
    accountName: "SM SHOES",
    accountNumber: "",
    instructions: "Transfer to the CBE account and share the receipt.",
    enabled: true,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: "SM SHOES",
  tagline: "Luxury women's footwear",
  logoUrl: "/smshoes.png",
  logoBgStyle: "obsidian",
  logoCustomBg: "#0A0A0C",
  whatsappNumber: "",
  phone: "",
  email: "",
  address: "",
  currency: "ETB",
  deliveryFee: 0,
  freeDeliveryThreshold: 3000,
  hero: {
    badge: "Royal Signature Atelier",
    badgeText: "Royal Signature Atelier",
    title: "Quiet Luxury For Her Steps",
    subtitle:
      "Discover handcrafted women's heels, refined flats, and radiant evening silhouettes designed for elegance across Ethiopia and the Somali region.",
    primaryCta: "Explore Collection",
    primaryCtaText: "Explore Collection",
    secondaryCta: "Our story",
    imageUrl:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  },
  campaign: {
    badge: "VIP Pre-Order • Limited Release",
    title: "The Royal Signature Collection • Crafted for Elegance",
    subtitle:
      "Hand-finished satin, champagne crystal hardware, and sculpted archival silhouettes crafted in strictly numbered editions for brides, galas, and collectors.",
    imageUrl:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
    whatsappMessage:
      "Hello SM SHOES, I would like to order from The Royal Signature Collection",
  },
  shop: {
    announcementText:
      "Luxury Women's Shoes • Free delivery in town on orders over 3,000 ETB • Order via WhatsApp or Pay via E-birr / Kaafi / CBE",
    freeDeliveryThreshold: 3000,
    minOrderAmount: 0,
  },
  promoBanner: {
    enabled: false,
    text: "",
    code: "",
  },
  about: {
    badge: "Our Heritage",
    title: "About SM SHOES",
    story:
      "Born for the modern woman who appreciates refined silhouettes and effortless poise, SM SHOES curates luxury heels, flats, and evening footwear with attentive local delivery and seamless mobile payments.",
    imageUrl:
      "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=1200&auto=format&fit=crop",
  },
  contact: {
    whatsappNumber: "+251 911 000 000",
    phone: "+251 911 000 000",
    email: "concierge@smshoes.com",
    atelierAddress: "Jigjiga & Dire Dawa Atelier",
    workingHours: "Sat – Thu: 9:00 AM – 8:00 PM",
  },
  testimonials: [
    {
      id: "rev-1",
      name: "Amina Mohamed",
      city: "Jigjiga",
      quote:
        "The Champagne Crystal Stiletto arrived the same afternoon in a gorgeous gold-stamped box. The comfort and finish feel truly couture.",
      rating: 5,
    },
    {
      id: "rev-2",
      name: "Sara Tadesse",
      city: "Hargeisa",
      quote:
        "Paying via CBE and confirming on WhatsApp took less than two minutes. My go-to boutique for wedding and evening shoes.",
      rating: 5,
    },
    {
      id: "rev-3",
      name: "Fardowsa Ali",
      city: "Dire Dawa",
      quote:
        "SM SHOES never misses on sizing. The Pearl Bridal Slingback is breathtaking in person—soft leather and timeless style.",
      rating: 5,
    },
  ],
  deliveryHubs: [
    {
      id: "hub-jigjiga",
      city: "Jigjiga",
      timeline: "Same-Day Concierge Delivery",
      active: true,
    },
    {
      id: "hub-diredawa",
      city: "Dire Dawa",
      timeline: "24h Express Delivery",
      active: true,
    },
    {
      id: "hub-hargeisa",
      city: "Hargeisa",
      timeline: "24–48h Cross-Border Delivery",
      active: true,
    },
  ],
  theme: {
    preset: "royal-obsidian",
    heroBg: "#0A0A0C",
    primaryColor: "#D4AF37",
    accentColor: "#E56B91",
    textColor: "#FAF9F6",
  },
  paymentAccounts,
  socialLinks: {
    instagram: "",
    facebook: "",
    tiktok: "",
    telegram: "",
  },
  seo: {
    title: "SM SHOES — Luxury Women's Footwear",
    description:
      "SM SHOES is a luxury women's shoes store for the Ethiopia and Somali market.",
  },
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, "siteSettings", SETTINGS_DOC_ID));
  if (!snapshot.exists()) return DEFAULT_SITE_SETTINGS;
  const data = snapshot.data() as Partial<SiteSettings>;
  return {
    ...DEFAULT_SITE_SETTINGS,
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
    contact: { ...DEFAULT_SITE_SETTINGS.contact!, ...(data.contact ?? {}) },
    testimonials: data.testimonials ?? DEFAULT_SITE_SETTINGS.testimonials,
    deliveryHubs: data.deliveryHubs ?? DEFAULT_SITE_SETTINGS.deliveryHubs,
    theme: { ...DEFAULT_SITE_SETTINGS.theme!, ...(data.theme ?? {}) },
    paymentAccounts:
      data.paymentAccounts ?? DEFAULT_SITE_SETTINGS.paymentAccounts,
  };
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, "siteSettings", SETTINGS_DOC_ID), settings);
}

export async function updateSiteSettings(settings: SiteSettings): Promise<void> {
  return saveSiteSettings(settings);
}
