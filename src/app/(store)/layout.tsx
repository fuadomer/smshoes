export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-full flex flex-col bg-pearl">{children}</div>;
}
