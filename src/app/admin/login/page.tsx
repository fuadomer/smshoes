"use client";

import { useAuth } from "@/components/admin/AuthProvider";
import { auth } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
} from "firebase/auth";
import { Eye, EyeOff, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

const REMEMBER_KEY = "smshoes.admin.email";
const HEELS_PHOTO =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=2400&q=80";

function loginErrorMessage(error: unknown) {
  const code =
    typeof error === "object" && error && "code" in error
      ? String((error as { code: string }).code)
      : "";

  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found" ||
    code === "auth/invalid-email"
  ) {
    return "Email or password is incorrect.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "Login failed. Please try again.";
}

function BrandMark() {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-[#D4AF37]/40 bg-white/10 font-display text-2xl text-[#D4AF37]">
        SM
      </span>
    );
  }
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#D4AF37]/75 bg-[#0A0A0C]/90 p-3 shadow-[0_0_32px_rgba(212,175,55,0.35)] backdrop-blur-md">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-1 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.22),transparent_70%)]"
      />
      <img
        src="/smshoes.png"
        alt="SM SHOES"
        onError={() => setFailed(true)}
        className="relative h-full w-full object-contain opacity-100"
      />
    </div>
  );
}

export default function AdminLoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [photoReady, setPhotoReady] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setEmail(saved);
      setRemember(true);
    }
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (auth) {
        try {
          await setPersistence(
            auth,
            remember ? browserLocalPersistence : browserSessionPersistence
          );
        } catch {
          // Ignore persistence errors so Master Admin fallback can still proceed
        }
      }
      const normalizedEmail = email.trim().toLowerCase();
      if (remember) window.localStorage.setItem(REMEMBER_KEY, normalizedEmail);
      else window.localStorage.removeItem(REMEMBER_KEY);
      await login(normalizedEmail, password);
      router.replace("/admin");
    } catch (caught) {
      setError(loginErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0A0A0C]">
      {photoReady ? (
        <img
          src={HEELS_PHOTO}
          alt=""
          onError={() => setPhotoReady(false)}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
      ) : null}
      <div className="absolute inset-0 bg-[#0A0A0C]/75" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.22),transparent_58%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0C]/40 via-transparent to-[#0A0A0C]" />

      <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-3xl border border-white/25 bg-white/10 p-8 shadow-2xl backdrop-blur-xl"
        >
          <BrandMark />
          <h1 className="mt-5 text-center font-display text-4xl text-white">
            Admin Login
          </h1>
          <p className="mt-2 text-center text-sm text-white/70">
            Welcome back, please login to your SM SHOES account
          </p>

          <label className="mt-8 block">
            <span className="sr-only">Email</span>
            <span className="relative block">
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="smshoes506@gmail.com"
                className="w-full rounded-full border border-white/30 bg-white/5 px-4 py-3 pr-12 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#D4AF37]"
              />
              <Mail
                size={18}
                className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-white/70"
              />
            </span>
          </label>

          <label className="mt-4 block">
            <span className="sr-only">Password</span>
            <span className="relative block">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                className="w-full rounded-full border border-white/30 bg-white/5 px-4 py-3 pr-12 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#D4AF37]"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-white/70"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>

          <label className="mt-4 flex items-center gap-2 text-sm text-white/80">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 accent-[#D4AF37]"
            />
            Remember me
          </label>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-2xl border border-[#E56B91]/40 bg-[#E56B91]/15 px-4 py-3 text-sm text-white"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className={cn(
              "mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E56B91] px-5 py-3 text-sm font-semibold text-white shadow-lg disabled:opacity-70"
            )}
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
            {submitting ? "Signing in" : "Login"}
          </button>

          <Link
            href="/"
            className="mt-6 block text-center text-sm text-white/60 transition-colors hover:text-white"
          >
            ← Back to SM SHOES Store
          </Link>
        </form>
      </div>
    </main>
  );
}
