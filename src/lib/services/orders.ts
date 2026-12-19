import type { Order, OrderStatus } from "@/types";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { requireDb } from "./firestore";

const COLLECTION = "orders";

function toOrder(id: string, data: Omit<Order, "id">): Order {
  return { id, ...data };
}

export function createOrderNumber(now = new Date()): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SM-${date}-${suffix}`;
}

export async function createOrder(
  order: Omit<Order, "id" | "createdAt" | "updatedAt" | "status"> & {
    status?: Order["status"];
  }
): Promise<Order> {
  const firestore = requireDb();
  const id = doc(collection(firestore, COLLECTION)).id;
  const timestamp = new Date().toISOString();
  const record: Order = {
    ...order,
    id,
    status: order.status ?? "pending",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  const { id: orderId, ...data } = record;
  await setDoc(doc(firestore, COLLECTION, orderId), data);
  return record;
}

export async function getOrders(): Promise<Order[]> {
  const firestore = requireDb();
  const snapshot = await getDocs(
    query(collection(firestore, COLLECTION), orderBy("createdAt", "desc"))
  );
  return snapshot.docs.map((entry) =>
    toOrder(entry.id, entry.data() as Omit<Order, "id">)
  );
}

export async function getOrder(id: string): Promise<Order | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, COLLECTION, id));
  if (!snapshot.exists()) return null;
  return toOrder(snapshot.id, snapshot.data() as Omit<Order, "id">);
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, COLLECTION, id), {
    status,
    updatedAt: new Date().toISOString(),
  });
}

export async function verifyOrderPayment(id: string): Promise<string> {
  const firestore = requireDb();
  const timestamp = new Date().toISOString();
  await updateDoc(doc(firestore, COLLECTION, id), {
    isPaid: true,
    status: "confirmed",
    paidAt: timestamp,
    updatedAt: timestamp,
  });
  return timestamp;
}
