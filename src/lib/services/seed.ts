import type { Category, Product } from "@/types";
import { saveCategory } from "./categories";
import { saveProduct } from "./products";
import { DEFAULT_SITE_SETTINGS, saveSiteSettings } from "./settings";

const now = "2026-01-01T00:00:00.000Z";

const categories: Category[] = [
  {
    id: "cat-heels",
    name: "Heels",
    slug: "heels",
    description: "Sculpted heels for evenings and occasions.",
    imageUrl:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
    order: 1,
    isActive: true,
    createdAt: now,
  },
  {
    id: "cat-flats",
    name: "Flats",
    slug: "flats",
    description: "Quiet luxury flats for every day.",
    imageUrl:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=1200&auto=format&fit=crop",
    order: 2,
    isActive: true,
    createdAt: now,
  },
  {
    id: "cat-sandals",
    name: "Sandals",
    slug: "sandals",
    description: "Open styles in gold, pearl, and rose.",
    imageUrl:
      "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?q=80&w=1200&auto=format&fit=crop",
    order: 3,
    isActive: true,
    createdAt: now,
  },
  {
    id: "cat-evening",
    name: "Evening",
    slug: "evening",
    description: "Bridal and evening silhouettes.",
    imageUrl:
      "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
    order: 4,
    isActive: true,
    createdAt: now,
  },
];

const shoes: Omit<Product, "categoryName" | "categoryId">[] = [
  {
    id: "prod-obsidian-stiletto",
    name: "Obsidian Stiletto",
    slug: "obsidian-stiletto",
    description: "A black satin stiletto with a gold-tipped heel.",
    price: 4800,
    compareAtPrice: 5600,
    currency: "ETB",
    images: [
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    colors: [{ name: "Obsidian", hex: "#0A0A0C" }],
    stock: 12,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prod-pearl-ballet",
    name: "Pearl Ballet Flat",
    slug: "pearl-ballet-flat",
    description: "A pearl leather ballet flat with a soft square toe.",
    price: 2900,
    compareAtPrice: null,
    currency: "ETB",
    images: [
      "https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["36", "37", "38", "39", "40", "41"],
    colors: [{ name: "Pearl", hex: "#FAF9F6" }],
    stock: 18,
    isFeatured: true,
    isNewArrival: false,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prod-rose-strap-sandal",
    name: "Rose Strap Sandal",
    slug: "rose-strap-sandal",
    description: "A rose leather sandal with a slender gold buckle.",
    price: 3400,
    compareAtPrice: 3900,
    currency: "ETB",
    images: [
      "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    colors: [{ name: "Rose", hex: "#E56B91" }],
    stock: 10,
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prod-midnight-court",
    name: "Midnight Court Heel",
    slug: "midnight-court-heel",
    description: "A closed court heel in deep black with a low platform.",
    price: 4200,
    compareAtPrice: null,
    currency: "ETB",
    images: [
      "https://images.unsplash.com/photo-1551489186-ccb95a1ea6a3?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    colors: [
      { name: "Obsidian", hex: "#0A0A0C" },
      { name: "Gold", hex: "#D4AF37" },
    ],
    stock: 8,
    isFeatured: false,
    isNewArrival: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prod-champagne-mule",
    name: "Champagne Mule",
    slug: "champagne-mule",
    description: "An open mule in champagne satin for evening wear.",
    price: 4500,
    compareAtPrice: 5100,
    currency: "ETB",
    images: [
      "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?auto=format&fit=crop&w=900&q=80",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    colors: [{ name: "Gold", hex: "#D4AF37" }],
    stock: 7,
    isFeatured: true,
    isNewArrival: false,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prod-silk-evening-slingback",
    name: "Silk Evening Slingback",
    slug: "silk-evening-slingback",
    description: "A slingback heel in ivory silk with a rose lining.",
    price: 5200,
    compareAtPrice: null,
    currency: "ETB",
    images: [
      "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    colors: [
      { name: "Pearl", hex: "#FAF9F6" },
      { name: "Rose", hex: "#E56B91" },
    ],
    stock: 6,
    isFeatured: false,
    isNewArrival: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
];

const categoryByProduct: Record<string, string> = {
  "prod-obsidian-stiletto": "cat-heels",
  "prod-pearl-ballet": "cat-flats",
  "prod-rose-strap-sandal": "cat-sandals",
  "prod-midnight-court": "cat-heels",
  "prod-champagne-mule": "cat-evening",
  "prod-silk-evening-slingback": "cat-evening",
};

/**
 * Upsert 4 categories, 6 luxury shoes, and the default site settings.
 * Safe to run again: it overwrites the same document ids.
 */
export async function seedDemoData(): Promise<void> {
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));

  await Promise.all(categories.map((category) => saveCategory(category)));

  await Promise.all(
    shoes.map((shoe) => {
      const categoryId = categoryByProduct[shoe.id] ?? "cat-heels";
      const product: Product = {
        ...shoe,
        categoryId,
        categoryName: categoryName.get(categoryId) ?? "",
      };
      return saveProduct(product);
    })
  );

  await saveSiteSettings(DEFAULT_SITE_SETTINGS);
}
