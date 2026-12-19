import type { PaymentMethod } from "./order";

export interface HeroContent {
  badge: string;
  badgeText?: string;
  title: string;
  subtitle: string;
  primaryCta: string;
  primaryCtaText?: string;
  secondaryCta: string;
  imageUrl: string;
}

export interface CampaignContent {
  badge: string;
  title: string;
  subtitle: string;
  story?: string;
  imageUrl: string;
  whatsappMessage: string;
}

export interface ShopContent {
  announcementText: string;
  freeDeliveryThreshold: number;
  minOrderAmount: number;
}

export interface PromoBanner {
  enabled: boolean;
  text: string;
  code: string;
}

export interface AboutContent {
  badge?: string;
  title: string;
  story: string;
  imageUrl: string;
}

export interface ContactContent {
  whatsappNumber: string;
  phone: string;
  email: string;
  atelierAddress: string;
  workingHours: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  city: string;
  quote: string;
  rating: number;
}

export interface DeliveryHubItem {
  id: string;
  city: string;
  timeline: string;
  active: boolean;
}

export interface PaymentAccount {
  method: PaymentMethod;
  label: string;
  accountName: string;
  accountNumber: string;
  instructions: string;
  enabled: boolean;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  tiktok: string;
  telegram: string;
}

export interface SeoSettings {
  title: string;
  description: string;
}

export type ThemePreset =
  | "royal-obsidian"
  | "champagne-ivory"
  | "blush-rose"
  | "midnight-navy"
  | "glass"
  | "glassmorphism"
  | "custom";

export interface ThemeSettings {
  preset: ThemePreset | string;
  heroBg: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
}

export type LogoBgStyle =
  | "obsidian"
  | "glass"
  | "white"
  | "transparent"
  | "custom";

/** Storefront copy and commerce rules. Every customer-facing string lives here. */
export interface SiteSettings {
  brandName: string;
  tagline: string;
  logoUrl: string;
  logoBgStyle?: LogoBgStyle;
  logoCustomBg?: string;
  whatsappNumber: string;
  phone: string;
  email: string;
  address: string;
  currency: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  hero: HeroContent;
  campaign?: CampaignContent;
  shop?: ShopContent;
  promoBanner: PromoBanner;
  about: AboutContent;
  contact?: ContactContent;
  testimonials?: TestimonialItem[];
  deliveryHubs?: DeliveryHubItem[];
  theme?: ThemeSettings;
  paymentAccounts: PaymentAccount[];
  socialLinks: SocialLinks;
  seo: SeoSettings;
}
