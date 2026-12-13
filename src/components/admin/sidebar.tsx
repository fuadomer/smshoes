import Link from "next/link";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/login", label: "Login" },
];

export function AdminSidebar() {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-card">
      <div className="border-b border-border px-5 py-5">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">
          SM SHOES
        </p>
        <p className="mt-1 text-sm font-semibold text-obsidian">Admin</p>
      </div>
      <nav className="flex flex-col gap-1 p-3">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-md px-3 py-2 text-sm font-medium text-obsidian/70 hover:bg-slate hover:text-obsidian"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
