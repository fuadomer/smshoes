"use client";

import { useAuth } from "@/components/admin/AuthProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { db } from "@/lib/firebase";
import { getOrders } from "@/lib/services/orders";
import { SETTINGS_DOC_ID } from "@/lib/services/settings";
import { cn } from "@/lib/utils";
import type { LogoBgStyle, Order, SiteSettings } from "@/types";
import { doc, onSnapshot } from "firebase/firestore";
import {
  Bell,
  ChevronDown,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface AdminSearchContextValue {
  query: string;
  setQuery: (value: string) => void;
}

const AdminSearchContext = createContext<AdminSearchContextValue>({
  query: "",
  setQuery: () => {},
});

export function useAdminSearch() {
  return useContext(AdminSearchContext);
}

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Shoes & Products", icon: ShoppingBag },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: Package, badge: true },
  { href: "/admin/settings", label: "Storefront CMS", icon: Settings },
  {
    href: "/admin/store-settings",
    label: "Store Settings",
    icon: SlidersHorizontal,
  },
] as const;

function LogoMark({
  logoBgStyle,
  logoCustomBg,
}: {
  logoBgStyle?: LogoBgStyle;
  logoCustomBg?: string;
}) {
  return (
    <BrandLogo
      logoBgStyle={logoBgStyle}
      logoCustomBg={logoCustomBg}
      size="sm"
    />
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notesOpen, setNotesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoBgStyle, setLogoBgStyle] = useState<LogoBgStyle>("obsidian");
  const [logoCustomBg, setLogoCustomBg] = useState("#0A0A0C");
  const [query, setQuery] = useState("");
  const searchContextValue = useMemo(() => ({ query, setQuery }), [query]);

  const pending = orders.filter((order) => order.status === "pending");

  useEffect(() => {
    let active = true;
    getOrders()
      .then((next) => {
        if (active) setOrders(next);
      })
      .catch(() => {
        if (active) setOrders([]);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      doc(db, "siteSettings", SETTINGS_DOC_ID),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data() as Partial<SiteSettings>;
        if (data.logoBgStyle) setLogoBgStyle(data.logoBgStyle);
        if (data.logoCustomBg) setLogoCustomBg(data.logoCustomBg);
      },
      () => {}
    );
  }, []);

  useEffect(() => {
    setOpen(false);
    setNotesOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    setProfileOpen(false);
    await logout();
    router.replace("/admin/login");
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 px-5 py-5">
        <LogoMark logoBgStyle={logoBgStyle} logoCustomBg={logoCustomBg} />
        <div className="min-w-0">
          <p className="truncate font-display text-xl leading-none text-[#0A0A0C]">
            SM SHOES
          </p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
            Admin Suite
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => {
          const active =
            "exact" in item && item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-[#FDF2F5] text-[#0A0A0C]"
                  : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Icon
                size={18}
                className={active ? "text-[#E56B91]" : "text-slate-400"}
              />
              <span className="flex-1">{item.label}</span>
              {"badge" in item && pending.length > 0 ? (
                <span className="grid min-w-5 place-items-center rounded-full bg-[#E56B91] px-1.5 text-[10px] font-semibold text-white">
                  {pending.length}
                </span>
              ) : null}
            </Link>
          );
        })}
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <ExternalLink size={18} className="text-slate-400" />
          View Live Store
        </a>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0A0A0C]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200/80 lg:block">
        {sidebar}
      </aside>

      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-[#0A0A0C]/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 shadow-xl transition-transform lg:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebar}
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md md:px-6">
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 lg:hidden"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>

          <label className="relative hidden min-w-0 flex-1 sm:block">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search shoes, orders, or customers..."
              className="w-full max-w-md rounded-full border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm outline-none placeholder:text-slate-400 focus:border-[#D4AF37]/60"
            />
          </label>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotesOpen((value) => !value)}
                className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white"
              >
                <Bell size={18} />
                {pending.length > 0 ? (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#E56B91]" />
                ) : null}
              </button>
              {notesOpen ? (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <p className="px-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Pending orders
                  </p>
                  {pending.length === 0 ? (
                    <p className="px-1 py-3 text-sm text-slate-500">
                      No orders waiting.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {pending.slice(0, 5).map((order) => (
                        <li key={order.id}>
                          <Link
                            href="/admin/orders"
                            className="block rounded-xl px-2 py-2 hover:bg-slate-50"
                          >
                            <p className="text-sm font-medium">
                              {order.customerName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {order.orderNumber} · {order.city}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotesOpen(false);
                  setProfileOpen((value) => !value);
                }}
                aria-expanded={profileOpen}
                aria-label="Account menu"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-3 pl-1 transition-colors hover:border-[#D4AF37]/60"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0A0A0C] font-display text-sm text-[#D4AF37]">
                  SM
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[180px] truncate text-xs font-semibold text-[#0A0A0C]">
                    {user?.email || "smshoes506@gmail.com"}
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Store Manager
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "hidden text-slate-400 transition-transform sm:block",
                    profileOpen && "rotate-180"
                  )}
                />
              </button>

              {profileOpen ? (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#D4AF37]/30 bg-white p-2 shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-xs font-semibold text-[#0A0A0C]">
                      {user?.email || "smshoes506@gmail.com"}
                    </p>
                    <span className="mt-1 inline-block rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-semibold text-[#0A0A0C]">
                      Store Manager
                    </span>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/admin/store-settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0A0A0C]"
                    >
                      <SlidersHorizontal size={14} className="text-[#D4AF37]" />
                      Store Settings
                    </Link>
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0A0A0C]"
                    >
                      <Settings size={14} className="text-[#D4AF37]" />
                      Storefront CMS
                    </Link>
                    <a
                      href="/"
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0A0A0C]"
                    >
                      <ExternalLink size={14} className="text-[#D4AF37]" />
                      View Live Store
                    </a>
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <LogOut size={14} />
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="px-4 py-6 md:px-6 md:py-8">
          <AdminSearchContext.Provider value={searchContextValue}>
            {children}
          </AdminSearchContext.Provider>
        </main>
      </div>
    </div>
  );
}
