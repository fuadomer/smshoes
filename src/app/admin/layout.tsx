"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { AuthProvider, useAuth } from "@/components/admin/AuthProvider";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

function LuxuryLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#0A0A0C] text-[#FAF9F6]">
      <div className="text-center">
        <p className="font-display text-4xl text-[#D4AF37]">SM</p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.35em] text-white/60">
          SM SHOES
        </p>
        <div className="mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      </div>
    </div>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const isLogin = pathname === "/admin/login";

  useEffect(() => {
    if (loading) return;
    if (isLogin && user) router.replace("/admin");
    if (!isLogin && !user) router.replace("/admin/login");
  }, [loading, isLogin, user, router]);

  if (loading || (isLogin && user) || (!isLogin && !user)) {
    return <LuxuryLoader />;
  }

  if (isLogin) return children;

  return <AdminShell>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AdminGate>{children}</AdminGate>
    </AuthProvider>
  );
}
