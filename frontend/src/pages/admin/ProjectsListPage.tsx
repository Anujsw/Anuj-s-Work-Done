import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  PlusCircle,
  Search,
  Send,
  Star,
  Trash2,
  EyeOff,
} from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { formatDate } from "../../lib/utils";
import type { Category, Project } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { ConfirmDialog, StatusBadge } from "../../components/ui/Primitives";
import { ProjectPreviewModal } from "../../components/public/ProjectPreviewModal";
import { useToast } from "../../components/ui/Toast";

export function ProjectsListPage({
  mode = "all",
}: {
  mode?: "all" | "draft" | "published";
}) {
  const { showToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState<"updated" | "newest" | "order" | "name">("order");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [previewProject, setPreviewProject] = useState<Project | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { sort };
      if (mode !== "all") params.publication = mode;
      if (search.trim()) params.search = search.trim();
      if (categoryId) params.category_id = categoryId;
      if (statusFilter) params.status = statusFilter;

      const [projList, catList] = await Promise.all([
        api.getAdminProjects(params),
        api.getAdminCategories(),
      ]);
      setProjects(projList);
      setCategories(catList);
      setSelectedIds([]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to load projects", "error");
    } finally {
      setLoading(false);
    }
  }, [mode, search, categoryId, statusFilter, sort, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleAll = () => {
    if (selectedIds.length === projects.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(projects.map((p) => p.id));
    }
  };

  const toggleOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    try {
      await fn();
      showToast(successMsg, "success");
      await loadData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Action failed", "error");
    }
  };

  const moveOrder = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    const items = copy.map((p, i) => ({ id: p.id, display_order: i }));
    await runAction(() => api.reorderProjects(items), "Display order updated");
  };

  const pageMeta = {
    all: { title: "All Projects", subtitle: "Manage drafts, published, featured, and archived projects" },
    draft: { title: "Drafts", subtitle: "Work-in-progress projects hidden from the public showcase" },
    published: { title: "Published Projects", subtitle: "Projects currently live on the public showcase" },
  }[mode];

  return (
    <AdminLayout
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <Link
          to="/admin/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg hover:opacity-90"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add New Project</span>
        </Link>
      }
    >
      {/* Filters & Bulk Actions */}
      <div className="rounded-xl border border-border bg-surface-elevated p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, slug, or tech..."
              className="h-9 w-full rounded-lg border border-border bg-bg pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-9 rounded-lg border border-border bg-bg px-3 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-bg px-3 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="LIVE">LIVE</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="IN DEVELOPMENT">IN DEVELOPMENT</option>
            <option value="COMING SOON">COMING SOON</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-9 rounded-lg border border-border bg-bg px-3 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="order">Sort: Display Order</option>
            <option value="updated">Sort: Recently Updated</option>
            <option value="newest">Sort: Newest</option>
            <option value="name">Sort: Name</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2">
            <span className="text-xs font-medium text-ink">
              {selectedIds.length} project(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => runAction(() => api.bulkProjectAction(selectedIds, "publish"), "Selected projects published")}
                className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
              >
                Publish
              </button>
              <button
                type="button"
                onClick={() => runAction(() => api.bulkProjectAction(selectedIds, "unpublish"), "Moved to drafts")}
                className="rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink"
              >
                Unpublish
              </button>
              <button
                type="button"
                onClick={() => runAction(() => api.bulkProjectAction(selectedIds, "feature"), "Marked featured")}
                className="rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink"
              >
                Feature
              </button>
              <button
                type="button"
                onClick={() => runAction(() => api.bulkProjectAction(selectedIds, "archive"), "Archived selected")}
                className="rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink"
              >
                Archive
              </button>
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Projects Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-border bg-surface-elevated">
        {loading ? (
          <div className="p-10 text-center text-sm text-ink-muted">Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-ink">No projects found</p>
            <p className="mt-1 text-xs text-ink-muted">
              Create your first project to publish it directly to the public website.
            </p>
            <Link
              to="/admin/projects/new"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg"
            >
              <PlusCircle className="h-4 w-4" />
              Add New Project
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface font-mono uppercase tracking-wider text-ink-subtle">
                  <th className="p-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === projects.length && projects.length > 0}
                      onChange={toggleAll}
                      aria-label="Select all projects"
                    />
                  </th>
                  <th className="p-3.5">Project</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">State</th>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Updated</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projects.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-surface/50 transition-colors">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleOne(p.id)}
                        aria-label={`Select ${p.name}`}
                      />
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-surface">
                          {p.thumbnail_url || p.cover_image_url ? (
                            <img
                              src={p.thumbnail_url || p.cover_image_url}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center font-mono text-[10px] text-ink-subtle">
                              NO IMG
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/admin/projects/${p.id}/edit`}
                            className="font-semibold text-sm text-ink hover:text-accent"
                          >
                            {p.name}
                          </Link>
                          <p className="font-mono text-[11px] text-ink-subtle">/{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-ink-muted">{p.category?.name || "—"}</td>
                    <td className="p-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                            p.is_published
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {p.is_published ? "PUBLISHED" : "DRAFT"}
                        </span>
                        {p.is_featured && (
                          <span className="rounded bg-purple-500/15 px-1.5 py-0.5 font-mono text-[10px] text-purple-500">
                            FEATURED
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="inline-flex items-center gap-1">
                        <span className="font-mono text-ink-muted w-6 text-center">{p.display_order}</span>
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 hover:bg-surface disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, 1)}
                          disabled={idx === projects.length - 1}
                          className="rounded p-1 hover:bg-surface disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-ink-subtle">
                      {formatDate(p.updated_at)}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewProject(p)}
                          title="Preview"
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          to={`/admin/projects/${p.id}/edit`}
                          title="Edit"
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        {p.is_published ? (
                          <button
                            type="button"
                            onClick={() => runAction(() => api.unpublishProject(p.id), "Moved to draft")}
                            title="Unpublish"
                            className="rounded-md p-1.5 text-amber-500 hover:bg-amber-500/10"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => runAction(() => api.publishProject(p.id), "Published to public site")}
                            title="Publish"
                            className="rounded-md p-1.5 text-emerald-500 hover:bg-emerald-500/10"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => runAction(() => api.toggleFeatureProject(p.id), "Toggled featured status")}
                          title="Feature / Unfeature"
                          className={`rounded-md p-1.5 hover:bg-surface ${
                            p.is_featured ? "text-amber-500" : "text-ink-muted"
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${p.is_featured ? "fill-current" : ""}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => runAction(() => api.duplicateProject(p.id), "Project duplicated as draft")}
                          title="Duplicate"
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => runAction(() => api.archiveProject(p.id), "Project archived")}
                          title="Archive"
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                        {p.live_url && (
                          <a
                            href={p.live_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open live website"
                            className="rounded-md p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          title="Delete"
                          className="rounded-md p-1.5 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        description={`Are you sure you want to permanently delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          setDeleteTarget(null);
          await runAction(() => api.deleteProject(id), "Project deleted");
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Delete Selected Projects"
        description={`Permanently delete ${selectedIds.length} selected project(s)?`}
        confirmLabel="Delete All Selected"
        danger
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={async () => {
          setBulkDeleteOpen(false);
          await runAction(() => api.bulkProjectAction(selectedIds, "delete"), "Deleted selected projects");
        }}
      />

      <ProjectPreviewModal project={previewProject} onClose={() => setPreviewProject(null)} />
    </AdminLayout>
  );
}

