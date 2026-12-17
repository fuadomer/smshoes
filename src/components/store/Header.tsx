"use client";

import { useCart } from "@/components/store/CartProvider";
import type { SiteSettings } from "@/types";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const NAV_LINKS = [
  { label: "Home", category: null, href: "#top" },
  { label: "Shop", category: "all", href: "#collection" },
  { label: "Heels", category: "heels", href: "#collection" },
  { label: "Flats", category: "flats", href: "#collection" },
  { label: "Sandals", category: "sandals", href: "#collection" },
  { label: "About Us", category: null, href: "#about" },
  { label: "Contact", category: null, href: "#contact" },
] as const;

export function Header({ settings }: { settings?: SiteSettings }) {
  const {
    cartCount,
    setIsCartOpen,
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
  } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const announcementText =
    settings?.shop?.announcementText?.trim() ||
    settings?.promoBanner?.text?.trim() ||
    "Luxury Women's Shoes • Free delivery in town on orders over 3,000 ETB • Order via WhatsApp or Pay via E-birr / Kaafi / CBE";
  const brandName = settings?.brandName?.trim() || "SM SHOES";
  const tagline = settings?.tagline?.trim() || "Luxury Atelier";
  const primaryColor = settings?.theme?.primaryColor || "#D4AF37";
  const accentColor = settings?.theme?.accentColor || "#E56B91";
  const heroBg = settings?.theme?.heroBg || "#0A0A0C";

  function handleNavClick(
    category: string | null,
    href: string,
    e: React.MouseEvent<HTMLAnchorElement>
  ) {
    if (category) {
      setActiveCategory(category);
    }
    setMobileMenuOpen(false);
    if (href.startsWith("#")) {
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    }
  }

  return (
    <>
      {/* Top Announcement Bar */}
      <div
        style={{ backgroundColor: heroBg }}
        className="px-4 py-2 text-center text-[11px] font-medium tracking-wide text-[#FAF9F6] sm:text-xs"
      >
        <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span style={{ color: primaryColor }}>✦</span>
          <span>{announcementText}</span>
          <span style={{ color: primaryColor }}>✦</span>
        </span>
      </div>

      {/* Sticky Luxury Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#D4AF37]/20 bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Mobile menu button + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="grid h-10 w-10 place-items-center rounded-full border border-[#0A0A0C]/10 text-[#0A0A0C] transition-colors hover:border-[#D4AF37] lg:hidden"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <Link
              href="/"
              onClick={() => setActiveCategory("all")}
              className="flex items-center gap-3"
            >
              <div className="relative flex items-center justify-center overflow-hidden rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-br from-[#181820] via-[#0A0A0C] to-[#141418] p-1.5 shadow-lg shadow-[#D4AF37]/30 before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.25)_0%,transparent_70%)]">
                <img
                  src="/smshoes.png"
                  alt="SM SHOES"
                  className="relative z-10 h-12 w-12 object-contain md:h-14 md:w-14"
                />
              </div>
              <div className="leading-none">
                <span className="font-display text-xl font-semibold tracking-wider text-[#0A0A0C] sm:text-2xl">
                  {brandName}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
                  {tagline}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((item) => {
              const isSelected =
                item.category !== null && activeCategory === item.category;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(item.category, item.href, e)}
                  className={`text-sm font-medium tracking-wide transition-colors hover:text-[#D4AF37] ${
                    isSelected
                      ? "text-[#D4AF37] underline decoration-[#D4AF37]/60 underline-offset-8"
                      : "text-[#0A0A0C]/80"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Search, Cart, Discrete Admin */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="relative hidden md:block">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#0A0A0C]/45"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search heels, flats..."
                aria-label="Search shoes"
                className="w-48 rounded-full border border-[#0A0A0C]/15 bg-white py-2 pr-4 pl-9 text-xs text-[#0A0A0C] outline-none transition-all placeholder:text-[#0A0A0C]/40 focus:w-56 focus:border-[#D4AF37]"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative inline-flex items-center gap-2 rounded-full border border-[#0A0A0C]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A0A0C] shadow-xs transition-all hover:border-[#D4AF37] hover:bg-[#FAF9F6]"
            >
              <ShoppingBag size={16} className="text-[#0A0A0C]" />
              <span className="hidden sm:inline">Bag</span>
              {cartCount > 0 ? (
                <span
                  style={{ backgroundColor: accentColor }}
                  className="grid min-w-5 h-5 place-items-center rounded-full px-1.5 text-[11px] font-bold text-white shadow-xs"
                >
                  {cartCount}
                </span>
              ) : (
                <span
                  style={{ color: accentColor }}
                  className="grid min-w-5 h-5 place-items-center rounded-full bg-[#E56B91]/15 px-1.5 text-[11px] font-bold"
                >
                  0
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search + Drawer */}
        <div className="border-t border-[#0A0A0C]/5 px-4 py-2 md:hidden">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#0A0A0C]/45"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search luxury shoes..."
              aria-label="Search shoes"
              className="w-full rounded-full border border-[#0A0A0C]/15 bg-white py-2 pr-4 pl-9 text-xs text-[#0A0A0C] outline-none placeholder:text-[#0A0A0C]/40 focus:border-[#D4AF37]"
            />
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav className="border-t border-[#D4AF37]/20 bg-[#FAF9F6] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(item.category, item.href, e)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#0A0A0C] transition-colors hover:bg-[#D4AF37]/10 hover:text-[#D4AF37]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}
