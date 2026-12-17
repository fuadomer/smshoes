"use client";

import { buildWhatsAppUrl } from "@/lib/utils";
import type { SiteSettings } from "@/types";
import { MapPin, MessageCircle, Phone } from "lucide-react";

export function Footer({ settings }: { settings?: SiteSettings }) {
  const rawWhatsapp = settings?.whatsappNumber?.trim() || "+251 911 000 000";
  const rawPhone = settings?.phone?.trim() || "+251 911 000 000";
  const whatsappUrl = buildWhatsAppUrl(
    rawWhatsapp,
    "Hello SM SHOES! I would like to inquire about your luxury women's footwear collection."
  );

  return (
    <footer
      id="contact"
      className="border-t border-[#D4AF37]/30 bg-[#0A0A0C] text-[#FAF9F6]"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          {/* Left: Vibrant Logo + Haute Tagline */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-br from-[#181820] via-[#0A0A0C] to-[#141418] p-1.5 shadow-lg shadow-[#D4AF37]/30 before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.25)_0%,transparent_70%)]">
              <img
                src="/smshoes.png"
                alt="SM SHOES"
                className="relative z-10 h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="font-display text-lg font-semibold tracking-wider text-[#FAF9F6]">
                SM SHOES
              </p>
              <p className="text-[11px] tracking-wide text-[#D4AF37]">
                SM SHOES • Haute Parfumerie &amp; Footwear
              </p>
            </div>
          </div>

          {/* Center/Right: VIP Contact Us Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-1.5 text-xs font-semibold text-[#F5E6B3] transition-colors hover:bg-[#D4AF37] hover:text-[#0A0A0C]"
            >
              <MessageCircle size={13} />
              WhatsApp VIP
            </a>
            <a
              href={`tel:${rawPhone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/85 transition-colors hover:border-[#D4AF37]/50"
            >
              <Phone size={13} className="text-[#D4AF37]" />
              {rawPhone}
            </a>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/80">
              <MapPin size={13} className="text-[#D4AF37]" />
              Jigjiga &amp; Dire Dawa Atelier
            </span>
          </div>
        </div>

        <div className="mt-4 border-t border-[#D4AF37]/15 pt-3 text-center text-[11px] text-[#D4AF37]/65">
          © 2026 SM SHOES. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default Footer;
