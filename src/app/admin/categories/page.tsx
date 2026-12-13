"use client";

import { Modal } from "@/components/ui/modal";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import {
  deleteCategory,
  getCategories,
  saveCategory,
} from "@/lib/services/categories";
import { getProducts } from "@/lib/services/products";
import { cn } from "@/lib/utils";
import type { Category, Product } from "@/types";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

interface CategoryDraft {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  order: number;
  isActive: boolean;
  createdAt: string;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function emptyDraft(): CategoryDraft {
  return {
    id: "",
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    order: 1,
    isActive: true,
    createdAt: "",
  };
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<CategoryDraft | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [nextCats, nextProds] = await Promise.all([
        getCategories(),
        getProducts(true),
      ]);
      setCategories(nextCats);
      setProducts(nextProds);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load categories."
      );
    } finally {
      setLoading(false);
    }
  }

  function liveShoeCount(category: Category) {
    return products.filter(
      (p) =>
        p.categoryId === category.id ||
        p.categoryName.toLowerCase() === category.name.toLowerCase()
    ).length;
  }

  async function toggleActive(category: Category) {
    setTogglingId(category.id);
    setError("");
    try {
      const updated = { ...category, isActive: !category.isActive };
      await saveCategory(updated);
      setCategories((prev) =>
        prev.map((c) => (c.id === category.id ? updated : c))
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not update status."
      );
    } finally {
      setTogglingId(null);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    const nextOrder =
      categories.reduce((max, category) => Math.max(max, category.order), 0) + 1;
    setSlugTouched(false);
    setDraft({ ...emptyDraft(), order: nextOrder });
  }

  function openEdit(category: Category) {
    setSlugTouched(true);
    setDraft({ ...category });
  }

  async function onUpload(file: File | undefined) {
    if (!file || !draft) return;
    setUploading(true);
    setError("");
    try {
      const imageUrl = await uploadImageToCloudinary(file, "categories");
      setDraft({ ...draft, imageUrl });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const name = draft.name.trim();
    const slug = slugify(draft.slug || name);
    if (!name || !slug) {
      setError("Name and slug are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const category: Category = {
        id: draft.id || crypto.randomUUID(),
        name,
        slug,
        description: draft.description.trim(),
        imageUrl: draft.imageUrl,
        order: Number.isFinite(draft.order) ? draft.order : 0,
        isActive: draft.isActive,
        createdAt: draft.createdAt || new Date().toISOString(),
      };
      await saveCategory(category);
      setDraft(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setError("");
    try {
      await deleteCategory(pendingDelete.id);
      setPendingDelete(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete category.");
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Catalog
          </p>
          <h1 className="mt-1 font-display text-4xl">Categories</h1>
          <p className="mt-1 text-sm text-slate-500">
            Heels, flats, sandals, and every collection on the storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0C] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus size={16} />
          New category
        </button>
      </header>

      {error ? (
        <p className="rounded-2xl border border-[#E56B91]/30 bg-[#FDF2F5] px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Slug</th>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8">
                  <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  No categories yet. Create the first collection.
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr key={category.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {category.imageUrl ? (
                        <img
                          src={category.imageUrl}
                          alt=""
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                      ) : (
                        <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#0A0A0C] font-display text-[#D4AF37]">
                          {category.name.slice(0, 1)}
                        </span>
                      )}
                      <div>
                        <p className="font-medium">
                          {category.name}{" "}
                          <span className="ml-1 text-xs font-normal text-[#D4AF37]">
                            • {liveShoeCount(category)} live{" "}
                            {liveShoeCount(category) === 1 ? "shoe" : "shoes"}
                          </span>
                        </p>
                        <p className="line-clamp-1 text-xs text-slate-500">
                          {category.description || "No description"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-slate-500 sm:table-cell">
                    {category.slug}
                  </td>
                  <td className="px-4 py-3">{category.order}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={togglingId === category.id}
                      onClick={() => void toggleActive(category)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                        category.isActive
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      )}
                    >
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          category.isActive ? "bg-emerald-500" : "bg-slate-400"
                        )}
                      />
                      {category.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => openEdit(category)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-slate-200"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${category.name}`}
                        onClick={() => setPendingDelete(category)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 text-[#E56B91]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit category" : "New category"}
      >
        {draft ? (
          <form onSubmit={onSave} className="space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Name</span>
              <input
                required
                value={draft.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setDraft({
                    ...draft,
                    name,
                    slug: slugTouched ? draft.slug : slugify(name),
                  });
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#D4AF37]"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Slug</span>
              <input
                required
                value={draft.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setDraft({ ...draft, slug: slugify(event.target.value) });
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#D4AF37]"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Description</span>
              <textarea
                value={draft.description}
                onChange={(event) =>
                  setDraft({ ...draft, description: event.target.value })
                }
                rows={3}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#D4AF37]"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Sort order</span>
                <input
                  type="number"
                  value={draft.order}
                  onChange={(event) =>
                    setDraft({ ...draft, order: Number(event.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#D4AF37]"
                />
              </label>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(event) =>
                    setDraft({ ...draft, isActive: event.target.checked })
                  }
                  className="size-4 accent-[#D4AF37]"
                />
                Active on the storefront
              </label>
            </div>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Image</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => void onUpload(event.target.files?.[0])}
                className="block w-full text-sm"
              />
              {uploading ? (
                <span className="mt-2 inline-flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 size={14} className="animate-spin" /> Uploading
                </span>
              ) : null}
              {draft.imageUrl ? (
                <img
                  src={draft.imageUrl}
                  alt=""
                  className="mt-3 h-28 w-full rounded-xl object-cover"
                />
              ) : null}
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-full px-4 py-2 text-sm text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0A0A0C] disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                Save category
              </button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete category"
      >
        <p className="text-sm text-slate-600">
          Remove {pendingDelete?.name}? Products in this collection stay in the
          catalog, but they will no longer be grouped under it.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPendingDelete(null)}
            className="rounded-full px-4 py-2 text-sm"
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            className="rounded-full bg-[#E56B91] px-4 py-2 text-sm font-semibold text-white"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
