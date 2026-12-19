"use client";

import { uploadImageToCloudinary } from "@/lib/cloudinary";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "@/lib/services/products";
import { formatPrice } from "@/lib/utils";
import type { Product, ProductColor } from "@/types";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit3,
  Footprints,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";

const CATEGORIES = [
  { id: "cat-heels", name: "Heels" },
  { id: "cat-flats", name: "Flats" },
  { id: "cat-sandals", name: "Sandals" },
  { id: "cat-evening", name: "Evening" },
] as const;

const SIZE_OPTIONS = ["36", "37", "38", "39", "40", "41", "42"] as const;

const COLOR_OPTIONS: ProductColor[] = [
  { name: "Gold", hex: "#D4AF37" },
  { name: "Obsidian Black", hex: "#0A0A0C" },
  { name: "Blush Rose", hex: "#E56B91" },
  { name: "Nude", hex: "#E5C8B0" },
  { name: "Crimson", hex: "#B91C1C" },
  { name: "Silver", hex: "#CBD5E1" },
];

const FALLBACK_SHOE_IMG =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface ShoeFormState {
  name: string;
  categoryName: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  description: string;
  sizes: string[];
  colors: ProductColor[];
  images: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  inStock: boolean;
}

const EMPTY_FORM: ShoeFormState = {
  name: "",
  categoryName: "Heels",
  price: "",
  compareAtPrice: "",
  stock: "10",
  description: "",
  sizes: ["37", "38", "39", "40"],
  colors: [COLOR_OPTIONS[0]],
  images: [],
  isFeatured: true,
  isNewArrival: true,
  inStock: true,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState<
    "all" | "in_stock" | "low_stock"
  >("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ShoeFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }

  async function loadProducts() {
    setLoading(true);
    try {
      const list = await getProducts(false);
      setProducts(list);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  const kpis = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.isActive).length;
    const featured = products.filter((p) => p.isFeatured).length;
    const lowStock = products.filter((p) => p.stock <= 3).length;
    return { total, active, featured, lowStock };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        categoryFilter === "All" ||
        item.categoryName.toLowerCase() === categoryFilter.toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q);
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "in_stock" && item.stock > 0 && item.isActive) ||
        (stockFilter === "low_stock" && item.stock <= 3);
      return matchesCategory && matchesQuery && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const discountPct = useMemo(() => {
    const price = Number(form.price);
    const compare = Number(form.compareAtPrice);
    if (
      Number.isFinite(price) &&
      Number.isFinite(compare) &&
      price > 0 &&
      compare > price
    ) {
      return Math.round(((compare - price) / compare) * 100);
    }
    return 0;
  }, [form.price, form.compareAtPrice]);

  function openAddModal() {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      categoryName: product.categoryName || "Heels",
      price: String(product.price),
      compareAtPrice: product.compareAtPrice
        ? String(product.compareAtPrice)
        : "",
      stock: String(product.stock ?? 0),
      description: product.description || "",
      sizes: product.sizes.length > 0 ? product.sizes : ["37", "38", "39", "40"],
      colors:
        product.colors.length > 0 ? product.colors : [COLOR_OPTIONS[0]],
      images: product.images.filter(Boolean),
      isFeatured: product.isFeatured,
      isNewArrival: product.isNewArrival,
      inStock: product.stock > 0 && product.isActive,
    });
    setFormError("");
    setModalOpen(true);
  }

  async function handleDuplicate(product: Product) {
    const now = new Date().toISOString();
    const copyName = `${product.name} (Copy)`;
    const duplicate: Product = {
      ...product,
      id: `prod-${slugify(copyName)}-${Date.now().toString(36)}`,
      name: copyName,
      slug: `${product.slug}-copy-${Date.now().toString(36).slice(-4)}`,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await createProduct(duplicate);
      showToast(`Duplicated "${product.name}".`);
      await loadProducts();
    } catch {
      showToast("Failed to duplicate shoe.");
    }
  }

  function toggleSize(size: string) {
    setForm((prev) => {
      const exists = prev.sizes.includes(size);
      return {
        ...prev,
        sizes: exists
          ? prev.sizes.filter((s) => s !== size)
          : [...prev.sizes, size].sort(),
      };
    });
  }

  function toggleColor(color: ProductColor) {
    setForm((prev) => {
      const exists = prev.colors.some((c) => c.name === color.name);
      return {
        ...prev,
        colors: exists
          ? prev.colors.filter((c) => c.name !== color.name)
          : [...prev.colors, color],
      };
    });
  }

  async function handleFilesUpload(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setFormError("");
    setUploading(true);
    try {
      const uploadedUrls = await Promise.all(
        files.map((file) => uploadImageToCloudinary(file, "smshoes/products"))
      );
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
      showToast(
        `${uploadedUrls.length} ${
          uploadedUrls.length === 1 ? "image" : "images"
        } uploaded to Cloudinary.`
      );
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  function setPrimaryImage(index: number) {
    setForm((prev) => {
      if (index <= 0 || index >= prev.images.length) return prev;
      const target = prev.images[index];
      const rest = prev.images.filter((_, idx) => idx !== index);
      return { ...prev, images: [target, ...rest] };
    });
  }

  function removeFormImage(index: number) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index),
    }));
  }

  function addUrlImage() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setUrlInput("");
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    if (event.dataTransfer.files?.length) {
      void handleFilesUpload(event.dataTransfer.files);
    }
  }

  async function saveProductRecord(keepOpenForNext: boolean) {
    setFormError("");

    const numericPrice = Number(form.price);
    const numericCompare = form.compareAtPrice
      ? Number(form.compareAtPrice)
      : null;
    const numericStock = form.inStock
      ? Math.max(Number(form.stock) || 1, 1)
      : 0;

    if (!form.name.trim()) {
      setFormError("Please enter a shoe name.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError("Please enter a valid price in ETB.");
      return;
    }
    if (form.sizes.length === 0) {
      setFormError("Select at least one size.");
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();
    const categoryObj =
      CATEGORIES.find((c) => c.name === form.categoryName) ?? CATEGORIES[0];
    const id =
      editingProduct?.id ??
      `prod-${slugify(form.name)}-${Date.now().toString(36)}`;

    const payload: Product = {
      id,
      name: form.name.trim(),
      slug: editingProduct?.slug || slugify(form.name),
      description: form.description.trim(),
      price: numericPrice,
      compareAtPrice:
        numericCompare && Number.isFinite(numericCompare)
          ? numericCompare
          : null,
      currency: "ETB",
      categoryId: categoryObj.id,
      categoryName: categoryObj.name,
      images: form.images,
      sizes: form.sizes,
      colors: form.colors.length > 0 ? form.colors : [COLOR_OPTIONS[0]],
      stock: numericStock,
      isFeatured: form.isFeatured,
      isNewArrival: form.isNewArrival,
      isActive: true,
      createdAt: editingProduct?.createdAt ?? now,
      updatedAt: now,
    };

    try {
      if (editingProduct) {
        await updateProduct(payload);
        showToast(`Updated "${payload.name}" successfully.`);
      } else {
        await createProduct(payload);
        showToast(`Added "${payload.name}" to catalog.`);
      }
      if (keepOpenForNext) {
        setEditingProduct(null);
        setForm({ ...EMPTY_FORM, categoryName: form.categoryName });
        setUrlInput("");
      } else {
        setModalOpen(false);
      }
      await loadProducts();
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    await saveProductRecord(false);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadProducts();
    } catch {
      showToast("Failed to delete shoe.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0C] px-4 py-3 text-xs font-semibold text-[#FAF9F6] shadow-xl">
          <CheckCircle2 size={16} className="text-[#D4AF37]" />
          {toast}
        </div>
      ) : null}

      {/* Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Catalog Management
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0A0A0C] sm:text-4xl">
            Shoes &amp; Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage luxury heels, flats, sandals, and evening editions with
            Cloudinary image hosting.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0A0A0C] to-[#1d1d22] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF37] shadow-md transition-transform hover:scale-[1.02]"
        >
          <Plus size={16} />
          Add New Shoe
        </button>
      </section>

      {/* KPI Stats Bar */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Shoes",
            value: kpis.total,
            icon: Footprints,
            badge: "bg-[#0A0A0C] text-[#D4AF37]",
          },
          {
            label: "Active in Store",
            value: kpis.active,
            icon: CheckCircle2,
            badge: "bg-emerald-500 text-white",
          },
          {
            label: "Featured Count",
            value: kpis.featured,
            icon: Sparkles,
            badge: "bg-[#D4AF37] text-[#0A0A0C]",
          },
          {
            label: "Low Stock Warning",
            value: kpis.lowStock,
            icon: AlertTriangle,
            badge: "bg-amber-400 text-[#0A0A0C]",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.label}
              className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${stat.badge}`}
              >
                <Icon size={18} />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className="text-2xl font-semibold text-[#0A0A0C]">
                  {stat.value}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Filters */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shoes by name..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["All", "Heels", "Flats", "Sandals", "Evening"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? "bg-[#0A0A0C] text-[#D4AF37]"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#D4AF37]"
              }`}
            >
              {cat}
            </button>
          ))}

          <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:inline-block" />

          {[
            { id: "all", label: "All Stock" },
            { id: "in_stock", label: "In Stock" },
            { id: "low_stock", label: "Low Stock" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                setStockFilter(opt.id as "all" | "in_stock" | "low_stock")
              }
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                stockFilter === opt.id
                  ? "bg-[#E56B91] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#E56B91]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="grid place-items-center rounded-2xl border border-slate-200/80 bg-white p-16">
          <Loader2 size={28} className="animate-spin text-[#D4AF37]" />
          <p className="mt-3 text-sm text-slate-500">Loading catalog...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-14 text-center">
          <p className="font-display text-2xl text-[#0A0A0C]">No shoes found</p>
          <p className="mt-1 text-sm text-slate-500">
            Adjust filters or click &ldquo;Add New Shoe&rdquo; to publish a pair.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const inStock = product.stock > 0 && product.isActive;
            const isLow = product.stock > 0 && product.stock <= 3;
            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={product.images[0] || FALLBACK_SHOE_IMG}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {product.isFeatured ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0C]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                        <Sparkles size={10} />
                        Featured
                      </span>
                    ) : null}
                    {product.isNewArrival ? (
                      <span className="rounded-full bg-[#E56B91] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                        New
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      !inStock
                        ? "bg-rose-500/90 text-white"
                        : isLow
                        ? "bg-amber-400 text-[#0A0A0C]"
                        : "bg-emerald-500/90 text-white"
                    }`}
                  >
                    {!inStock
                      ? "Out of Stock"
                      : isLow
                      ? `Low Stock (${product.stock})`
                      : `In Stock (${product.stock})`}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E56B91]">
                    {product.categoryName}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-semibold text-[#0A0A0C]">
                    {product.name}
                  </h2>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-base font-bold text-[#0A0A0C]">
                      {formatPrice(product.price, "ETB")}
                    </span>
                    {product.compareAtPrice &&
                    product.compareAtPrice > product.price ? (
                      <>
                        <span className="text-xs text-slate-400 line-through">
                          {formatPrice(product.compareAtPrice, "ETB")}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          -
                          {Math.round(
                            ((product.compareAtPrice - product.price) /
                              product.compareAtPrice) *
                              100
                          )}
                          %
                        </span>
                      </>
                    ) : null}
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Sizes: {product.sizes.join(", ") || "—"}
                  </p>

                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#D4AF37] hover:text-[#0A0A0C]"
                    >
                      <Edit3 size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(product)}
                      title="Duplicate Shoe"
                      aria-label={`Duplicate ${product.name}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#D4AF37]"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0C]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#D4AF37]/30 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                  {editingProduct ? "Update Shoe" : "New Addition"}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
                  {editingProduct ? editingProduct.name : "Add New Luxury Shoe"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 text-slate-500 hover:text-[#0A0A0C]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Shoe Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Royal Gold Stiletto"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Category *
                  </span>
                  <select
                    value={form.categoryName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        categoryName: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Price (ETB) *
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    placeholder="4800"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Compare-at Price</span>
                    {discountPct > 0 ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        -{discountPct}% OFF
                      </span>
                    ) : null}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.compareAtPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        compareAtPrice: e.target.value,
                      }))
                    }
                    placeholder="5400"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Stock Quantity
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stock: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D4AF37]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Description
                </span>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Crafted with satin finish and cushioned leather insole..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#D4AF37]"
                />
              </label>

              {/* Sizes */}
              <div>
                <span className="text-xs font-semibold text-slate-700">
                  Available Sizes
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SIZE_OPTIONS.map((size) => {
                    const checked = form.sizes.includes(size);
                    return (
                      <label
                        key={size}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          checked
                            ? "border-[#D4AF37] bg-[#0A0A0C] text-[#D4AF37]"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSize(size)}
                          className="sr-only"
                        />
                        {size}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Colors */}
              <div>
                <span className="text-xs font-semibold text-slate-700">
                  Color Swatches
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((color) => {
                    const selected = form.colors.some(
                      (c) => c.name === color.name
                    );
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#0A0A0C]"
                            : "border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: color.hex }}
                        />
                        {color.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-Image Upload Zone */}
              <div>
                <span className="text-xs font-semibold text-slate-700">
                  Product Images (Multi-Angle Cloudinary Upload)
                </span>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                    dragActive
                      ? "border-[#D4AF37] bg-[#D4AF37]/10"
                      : "border-slate-200 bg-slate-50 hover:border-[#D4AF37]"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void handleFilesUpload(e.target.files);
                      }
                    }}
                    className="hidden"
                  />

                  {uploading ? (
                    <div className="flex flex-col items-center py-3">
                      <Loader2
                        size={26}
                        className="animate-spin text-[#D4AF37]"
                      />
                      <p className="mt-2 text-xs font-semibold text-slate-600">
                        Uploading images to Cloudinary...
                      </p>
                    </div>
                  ) : (
                    <>
                      <ImagePlus size={26} className="text-[#D4AF37]" />
                      <p className="mt-2 text-xs font-semibold text-slate-700">
                        Drag &amp; drop multiple shoe photos here, or click to
                        browse
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Select multiple angles at once (JPEG, PNG, WebP up to
                        5MB each)
                      </p>
                    </>
                  )}
                </div>

                {form.images.length > 0 ? (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <img
                          src={url}
                          alt={`Shoe angle ${idx + 1}`}
                          className="h-24 w-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1.5 left-1.5 rounded-full bg-[#0A0A0C]/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#D4AF37]">
                            Primary Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(idx)}
                            className="absolute top-1.5 left-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[9px] font-semibold text-[#0A0A0C] shadow-xs hover:bg-[#D4AF37]"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFormImage(idx)}
                          aria-label="Delete image"
                          className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-rose-600/90 text-white shadow-xs hover:bg-rose-700"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="mt-2 flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Or paste HTTPS image URL and click Add"
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    type="button"
                    onClick={addUrlImage}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#D4AF37]"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Toggles */}
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                {[
                  { key: "isFeatured", label: "Featured on Homepage" },
                  { key: "isNewArrival", label: "New Arrival" },
                  { key: "inStock", label: "In Stock" },
                ].map((toggle) => {
                  const checked = form[
                    toggle.key as keyof ShoeFormState
                  ] as boolean;
                  return (
                    <label
                      key={toggle.key}
                      className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-slate-700"
                    >
                      <span>{toggle.label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            [toggle.key]: e.target.checked,
                          }))
                        }
                        className="size-4 accent-[#D4AF37]"
                      />
                    </label>
                  );
                })}
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
                >
                  {formError}
                </p>
              ) : null}

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || uploading}
                  onClick={() => void saveProductRecord(true)}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-[#D4AF37] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0C] transition-colors hover:bg-[#D4AF37]/10 disabled:opacity-60"
                >
                  Save &amp; Add Another Shoe
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0C] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF37] disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : null}
                  {editingProduct ? "Update Shoe" : "Save Shoe"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0C]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-semibold text-[#0A0A0C]">
              Delete Shoe?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-[#0A0A0C]">
                {deleteTarget.name}
              </span>{" "}
              from the SM SHOES catalog? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : null}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
