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

function toCategory(id: string, data: Omit<Category, "id">): Category {
  return { id, ...data };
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
