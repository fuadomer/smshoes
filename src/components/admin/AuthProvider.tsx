"use client";

import { auth } from "@/lib/firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface AdminUser {
  email: string | null;
  uid: string;
  displayName: string | null;
}

type AuthUser = User | AdminUser;

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const MASTER_ADMIN_STORAGE_KEY = "smshoes.admin.masterSession";
const MASTER_ADMIN_COOKIE = "smshoes_admin_session";
const MASTER_ADMIN_EMAIL = "smshoes506@gmail.com";
const MASTER_ADMIN_EMAILS = new Set([
  "smshoes506@gmail.com",
  "smshoes506@gamil.com",
]);
const MASTER_ADMIN_PASSWORD = "smshoes1234";

const MASTER_ADMIN_USER: AdminUser = {
  email: MASTER_ADMIN_EMAIL,
  uid: "smshoes-master-admin",
  displayName: "SM SHOES Owner",
};

function persistMasterSession() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    MASTER_ADMIN_STORAGE_KEY,
    JSON.stringify(MASTER_ADMIN_USER)
  );
  document.cookie = `${MASTER_ADMIN_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

function readMasterSession(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MASTER_ADMIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminUser;
      if (parsed?.uid === MASTER_ADMIN_USER.uid) return parsed;
    }
  } catch {
    // Ignore malformed localStorage data
  }
  if (document.cookie.includes(`${MASTER_ADMIN_COOKIE}=1`)) {
    return MASTER_ADMIN_USER;
  }
  return null;
}

function clearMasterSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(MASTER_ADMIN_STORAGE_KEY);
  document.cookie = `${MASTER_ADMIN_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setUser(readMasterSession());
      setLoading(false);
      return;
    }

    return onAuthStateChanged(auth, (next) => {
      if (next) {
        setUser(next);
      } else {
        setUser(readMasterSession());
      }
      setLoading(false);
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async login(email, password) {
        const normalizedEmail = email.trim().toLowerCase();
        const isMasterAdmin =
          MASTER_ADMIN_EMAILS.has(normalizedEmail) &&
          password === MASTER_ADMIN_PASSWORD;

        if (isMasterAdmin) {
          persistMasterSession();
          setUser(MASTER_ADMIN_USER);
          return;
        }

        if (!auth) {
          throw new Error("Firebase Auth is not configured.");
        }
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      },
      async logout() {
        clearMasterSession();
        setUser(null);
        if (!auth) return;
        try {
          await signOut(auth);
        } catch {
          // Ignore Firebase signOut errors during fallback session logout
        }
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
