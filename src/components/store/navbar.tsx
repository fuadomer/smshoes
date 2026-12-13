import Link from "next/link";

export function StoreNavbar() {
  return (
    <header className="border-b border-border/80 bg-pearl/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="font-display text-2xl tracking-wide text-obsidian"
        >
          SM SHOES
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium text-obsidian/70">
          <Link href="/shop" className="hover:text-gold">
            Shop
          </Link>
          <Link href="/admin" className="hover:text-gold">
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
