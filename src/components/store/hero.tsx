import Link from "next/link";

export interface StoreHeroProps {
  title?: string;
  subtitle?: string;
  ctaHref?: string;
  ctaLabel?: string;
}

export function StoreHero({
  title = "SM SHOES",
  subtitle = "Quiet luxury for every step",
  ctaHref = "/shop",
  ctaLabel = "Shop the Collection",
}: StoreHeroProps) {
  return (
    <section className="relative overflow-hidden bg-obsidian px-6 py-24 text-pearl md:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(212,175,55,0.18),_transparent_60%)]"
      />
      <div className="relative mx-auto max-w-4xl text-center">
        <h1 className="font-display text-5xl md:text-7xl">{title}</h1>
        <p className="mx-auto mt-4 max-w-md font-display text-xl text-pearl/70 md:text-2xl">
          {subtitle}
        </p>
        <Link
          href={ctaHref}
          className="mt-8 inline-flex rounded-md bg-gold px-6 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-hover"
        >
          {ctaLabel}
        </Link>
      </div>
    </section>
  );
}
