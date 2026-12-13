import { db, isFirebaseConfigured } from "@/lib/firebase";
import type { Firestore } from "firebase/firestore";

export function requireDb(): Firestore {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      "Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local."
    );
  }
  return db;
}
