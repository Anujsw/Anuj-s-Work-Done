import React, { useEffect, useState } from "react";
import { Edit3, Plus, Save, Trash2, X } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import type { Category } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { CategoryIcon, ConfirmDialog } from "../../components/ui/Primitives";
import { useToast } from "../../components/ui/Toast";

const ICON_OPTIONS = [
  "Globe",
  "AppWindow",
  "BrainCircuit",
  "Cpu",
  "Layers",
  "FlaskConical",
  "Code2",
  "Terminal",
  "Sparkles",
  "Folder",
];

export function CategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("Globe");
  const [accentColor, setAccentColor] = useState("#2563EB");
  const [displayOrder, setDisplayOrder] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      setCategories(await api.getAdminCategories());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setIcon("Globe");
    setAccentColor("#2563EB");
    setDisplayOrder(categories.length + 1);
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setIcon(cat.icon);
    setAccentColor(cat.accent_color);
    setDisplayOrder(cat.display_order);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.updateCategory(editing.id, {
          name,
          description,
          icon,
          accent_color: accentColor,
          display_order: displayOrder,
        });
        showToast("Category updated", "success");
      } else {
        await api.createCategory({
          name,
          description,
          icon,
          accent_color: accentColor,
          display_order: displayOrder,
        });
        showToast("Category created", "success");
      }
      resetForm();
      await load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to save category", "error");
    }
  };

  return (
    <AdminLayout
      title="Categories"
      subtitle="Manage the Bento Grid categories displayed on the public showcase"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4 lg:col-span-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">
              {editing ? "Edit Category" : "Add Category"}
            </h2>
            {editing && (
              <button type="button" onClick={resetForm} className="text-xs text-ink-muted hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted">Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Developer Tools"
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-muted">Icon</label>
              <select
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted">Accent Color</label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="mt-1.5 h-10 w-full cursor-pointer rounded-lg border border-border bg-bg p-1"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted">Display Order</label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink text-xs font-medium text-bg hover:opacity-90"
          >
            {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{editing ? "Update Category" : "Create Category"}</span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {loading ? (
            <p className="text-sm text-ink-muted">Loading categories...</p>
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-surface-elevated p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface"
                    style={{ color: cat.accent_color }}
                  >
                    <CategoryIcon name={cat.icon} className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm font-semibold text-ink">{cat.name}</h3>
                      <span className="rounded bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                        {cat.project_count} projects
                      </span>
                      <span className="font-mono text-[10px] text-ink-subtle">
                        order: {cat.display_order}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{cat.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="rounded-lg border border-border bg-surface p-2 text-ink-muted hover:text-ink"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="rounded-lg border border-border bg-surface p-2 text-rose-500 hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        description={`Delete category "${deleteTarget?.name}"? Existing projects in this category will remain intact as uncategorized.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          setDeleteTarget(null);
          try {
            await api.deleteCategory(id);
            showToast("Category deleted", "success");
            await load();
          } catch (err) {
            showToast(err instanceof ApiError ? err.detail : "Failed to delete", "error");
          }
        }}
      />
    </AdminLayout>
  );
}

