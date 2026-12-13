import type { Product } from "@/types";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { requireDb } from "./firestore";

const COLLECTION = "products";

function toProduct(id: string, data: Omit<Product, "id">): Product {
  return { id, ...data };
}

export async function getProducts(activeOnly = false): Promise<Product[]> {
  const firestore = requireDb();
  const snapshot = await getDocs(collection(firestore, COLLECTION));
  return snapshot.docs
    .map((entry) => toProduct(entry.id, entry.data() as Omit<Product, "id">))
    .filter((product) => (activeOnly ? product.isActive : true))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const firestore = requireDb();
  const snapshot = await getDocs(
    query(collection(firestore, COLLECTION), where("slug", "==", slug))
  );
  const entry = snapshot.docs[0];
  if (!entry) return null;
  return toProduct(entry.id, entry.data() as Omit<Product, "id">);
}

export async function getProduct(id: string): Promise<Product | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, COLLECTION, id));
  if (!snapshot.exists()) return null;
  return toProduct(snapshot.id, snapshot.data() as Omit<Product, "id">);
}

export async function getProductsByCategory(
  categoryId: string
): Promise<Product[]> {
  const firestore = requireDb();
  const snapshot = await getDocs(
    query(collection(firestore, COLLECTION), where("categoryId", "==", categoryId))
  );
  return snapshot.docs
    .map((entry) => toProduct(entry.id, entry.data() as Omit<Product, "id">))
    .filter((product) => product.isActive);
}

export async function saveProduct(product: Product): Promise<void> {
  const firestore = requireDb();
  const { id, ...data } = product;
  await setDoc(doc(firestore, COLLECTION, id), data, { merge: true });
}

export async function createProduct(product: Product): Promise<void> {
  return saveProduct(product);
}

export async function updateProduct(product: Product): Promise<void> {
  return saveProduct(product);
}

export async function deleteProduct(id: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, COLLECTION, id));
}
