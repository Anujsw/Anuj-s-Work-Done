import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  FileEdit,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  PlusCircle,
  Send,
  Tags,
  BarChart2,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { api } from "../../lib/api";
import { formatDate } from "../../lib/utils";
import type { DashboardOverview } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { Skeleton, StatusBadge } from "../../components/ui/Primitives";

export function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const maxCatCount = data
    ? Math.max(1, ...data.categories_breakdown.map((c) => c.count))
    : 1;

  const kpiCards = data
    ? [
        { label: "Total Projects", value: data.total_projects, icon: FolderKanban, to: "/admin/projects", color: "text-accent" },
        { label: "Published Projects", value: data.published_projects, icon: Send, to: "/admin/published", color: "text-emerald-500" },
        { label: "Draft Projects", value: data.draft_projects, icon: FileEdit, to: "/admin/drafts", color: "text-amber-500" },
        { label: "Total Categories", value: data.categories_breakdown.length, icon: Tags, to: "/admin/categories", color: "text-purple-500" },
        { label: "Featured Projects", value: data.featured_projects, icon: Globe, to: "/admin/projects", color: "text-blue-500" },
        { label: "Media Assets", value: data.media_assets_count, icon: ImageIcon, to: "/admin/media", color: "text-rose-500" },
      ]
    : [];

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="Overview of projects, publication status, media, and recent CMS activity"
      actions={
        <Link
          to="/admin/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add New Project</span>
        </Link>
      }
    >
      {loading || !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-64 lg:col-span-5" />
            <Skeleton className="h-64 lg:col-span-7" />
          </div>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <p className="mt-2 text-sm text-rose-600">{error}</p>
          <button
            onClick={load}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group rounded-xl border border-border bg-surface-elevated p-5 transition-all hover:border-border-strong hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      {card.label}
                    </span>
                    <Icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-ink">
                    {card.value}
                  </p>
                  <div className="mt-2 flex items-center gap-1 text-[11px] text-ink-subtle">
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    <span>View details</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Categories + Recent Projects */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Category distribution */}
            <div className="rounded-xl border border-border bg-surface-elevated p-6 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-ink">
                  Projects by Category
                </h2>
                <BarChart2 className="h-4 w-4 text-ink-subtle" />
              </div>
              <div className="mt-5 space-y-4">
                {data.categories_breakdown.map((cat) => (
                  <div key={cat.id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{cat.name}</span>
                      <span className="font-mono text-ink-muted">{cat.count}</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, Math.round((cat.count / maxCatCount) * 100))}%`,
                          backgroundColor: cat.accent_color || "var(--accent)",
                        }}
                      />
                    </div>
                  </div>
                ))}
                {data.categories_breakdown.length === 0 && (
                  <p className="text-xs text-ink-muted">No categories defined.</p>
                )}
              </div>
            </div>

            {/* Recent Projects Table */}
            <div className="rounded-xl border border-border bg-surface-elevated p-6 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-ink">
                  Recent Projects
                </h2>
                <Link
                  to="/admin/projects"
                  className="text-xs text-accent hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border font-mono uppercase tracking-wider text-ink-subtle">
                      <th className="py-2.5 pr-4">Project</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Featured</th>
                      <th className="py-2.5">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[...data.recently_added, ...data.recently_updated]
                      .slice(0, 8)
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-surface/60">
                          <td className="py-2.5 pr-4">
                            <Link
                              to={`/admin/projects/${p.id}/edit`}
                              className="font-medium text-ink hover:text-accent transition-colors"
                            >
                              {p.name}
                            </Link>
                          </td>
                          <td className="py-2.5 pr-4 text-ink-muted">
                            {p.category?.name || "—"}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="py-2.5 pr-4">
                            {p.is_featured ? (
                              <CheckCircle2 className="h-4 w-4 text-accent" />
                            ) : (
                              <span className="text-ink-subtle">—</span>
                            )}
                          </td>
                          <td className="py-2.5 font-mono text-[11px] text-ink-subtle">
                            {formatDate(p.updated_at)}
                          </td>
                        </tr>
                      ))}
                    {data.recently_added.length === 0 &&
                      data.recently_updated.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-6 text-center text-ink-muted"
                          >
                            No projects yet. Create your first project.
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Quick Actions + Public Preview + Recent Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Quick Actions */}
            <div className="rounded-xl border border-border bg-surface-elevated p-6 lg:col-span-4">
              <h2 className="font-display text-base font-semibold text-ink">
                Quick Actions
              </h2>
              <div className="mt-4 space-y-2">
                {[
                  { label: "Create New Project", to: "/admin/projects/new", icon: PlusCircle },
                  { label: "Upload Media", to: "/admin/media", icon: ImageIcon },
                  { label: "Manage Categories", to: "/admin/categories", icon: Tags },
                  { label: "Edit Website Settings", to: "/admin/settings", icon: Globe },
                  { label: "View Public Website", to: "/", icon: ExternalLink, external: true },
                ].map((action) => {
                  const Icon = action.icon;
                  if (action.external) {
                    return (
                      <a
                        key={action.label}
                        href={action.to}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-ink hover:border-border-strong hover:bg-surface/80 transition-colors"
                      >
                        <Icon className="h-4 w-4 text-accent" />
                        <span>{action.label}</span>
                        <ArrowRight className="ml-auto h-3.5 w-3.5 text-ink-subtle" />
                      </a>
                    );
                  }
                  return (
                    <Link
                      key={action.label}
                      to={action.to}
                      className="inline-flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-ink hover:border-border-strong hover:bg-surface/80 transition-colors"
                    >
                      <Icon className="h-4 w-4 text-accent" />
                      <span>{action.label}</span>
                      <ArrowRight className="ml-auto h-3.5 w-3.5 text-ink-subtle" />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Public Website Preview */}
            <div className="rounded-xl border border-border bg-surface-elevated p-6 lg:col-span-4">
              <h2 className="font-display text-base font-semibold text-ink">
                Public Website
              </h2>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3">
                  <span className="text-xs text-ink-muted">Status</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3">
                  <span className="text-xs text-ink-muted">Published Projects</span>
                  <span className="font-mono text-sm font-bold text-ink">
                    {data.published_projects}
                  </span>
                </div>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-medium text-white hover:opacity-90 transition-opacity"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Website
                </a>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="rounded-xl border border-border bg-surface-elevated p-6 lg:col-span-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-semibold text-ink">
                  Recent Activity
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {data.recent_activity.length === 0 ? (
                  <p className="text-xs text-ink-muted">No activity recorded yet.</p>
                ) : (
                  data.recent_activity.slice(0, 6).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3"
                    >
                      <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-ink">
                          {log.action.replace(/_/g, " ")}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-ink-subtle">
                          {log.entity_name || log.entity_type} · {new Date(log.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}