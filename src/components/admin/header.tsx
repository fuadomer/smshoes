export interface AdminHeaderProps {
  title?: string;
  subtitle?: string;
}

export function AdminHeader({
  title = "Dashboard",
  subtitle = "Store performance at a glance",
}: AdminHeaderProps) {
  return (
    <header className="border-b border-border bg-card px-6 py-4">
      <h1 className="text-xl font-semibold text-obsidian">{title}</h1>
      <p className="mt-0.5 text-sm text-obsidian/50">{subtitle}</p>
    </header>
  );
}
