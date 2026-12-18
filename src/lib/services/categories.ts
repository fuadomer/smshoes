import type { Category } from "@/types";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  where,
  query,
} from "firebase/firestore";
import { requireDb } from "./firestore";

const COLLECTION = "categories";

const STALE_CATEGORY_IMAGES = new Set([
  "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?q=80&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=900&q=80",
]);

const LUXURY_CATEGORY_FALLBACKS: Record<string, string> = {
  heels:
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  flats:
    "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=1200&auto=format&fit=crop",
  sandals:
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop",
  evening:
    "https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=1200&auto=format&fit=crop",
};

function toCategory(id: string, data: Omit<Category, "id">): Category {
  const slugKey = (data.slug || data.name || "").toLowerCase();
  const isStale =
    !data.imageUrl ||
    STALE_CATEGORY_IMAGES.has(data.imageUrl) ||
    data.imageUrl.includes("photo-1595950653106") ||
    data.imageUrl.includes("photo-1608256246200");
  return {
    id,
    ...data,
    imageUrl: isStale
      ? LUXURY_CATEGORY_FALLBACKS[slugKey] ?? LUXURY_CATEGORY_FALLBACKS.heels
      : data.imageUrl,
  };
}

export async function getCategories(activeOnly = false): Promise<Category[]> {
  const firestore = requireDb();
  const snapshot = await getDocs(collection(firestore, COLLECTION));
  return snapshot.docs
    .map((entry) => toCategory(entry.id, entry.data() as Omit<Category, "id">))
    .filter((category) => (activeOnly ? category.isActive : true))
    .sort((a, b) => a.order - b.order);
}

export async function getCategoryBySlug(
  slug: string
): Promise<Category | null> {
  const firestore = requireDb();
  const snapshot = await getDocs(
    query(collection(firestore, COLLECTION), where("slug", "==", slug))
  );
  const entry = snapshot.docs[0];
  if (!entry) return null;
  return toCategory(entry.id, entry.data() as Omit<Category, "id">);
}

export async function saveCategory(category: Category): Promise<void> {
  const firestore = requireDb();
  const { id, ...data } = category;
  await setDoc(doc(firestore, COLLECTION, id), data, { merge: true });
}

export async function getCategory(id: string): Promise<Category | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, COLLECTION, id));
  if (!snapshot.exists()) return null;
  return toCategory(snapshot.id, snapshot.data() as Omit<Category, "id">);
}

export async function deleteCategory(id: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, COLLECTION, id));
}
