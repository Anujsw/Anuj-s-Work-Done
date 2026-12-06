import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Clock,
  FileEdit,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  PlusCircle,
  Send,
} from "lucide-react";
import { api } from "../../lib/api";
import { formatDate } from "../../lib/utils";
import type { DashboardOverview } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { Skeleton, StatusBadge } from "../../components/ui/Primitives";

export function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboard()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const maxCatCount = data
    ? Math.max(1, ...data.categories_breakdown.map((c) => c.count))
    : 1;

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="Overview of projects, publication status, media, and recent CMS activity"
      actions={
        <Link
          to="/admin/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg hover:opacity-90 transition-opacity"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add New Project</span>
        </Link>
      }
    >
      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Total Projects", value: data.total_projects, icon: FolderKanban, to: "/admin/projects" },
              { label: "Published Projects", value: data.published_projects, icon: Send, to: "/admin/published" },
              { label: "Live Websites", value: data.live_websites, icon: Globe, to: "/admin/published" },
              { label: "Draft Projects", value: data.draft_projects, icon: FileEdit, to: "/admin/drafts" },
              { label: "Media Assets", value: data.media_assets_count, icon: ImageIcon, to: "/admin/media" },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="rounded-xl border border-border bg-surface-elevated p-5 transition-all hover:border-border-strong hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>{card.label}</span>
                    <Icon className="h-4 w-4 text-accent" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-ink">{card.value}</p>
                </Link>
              );
            })}
          </div>

          {/* Categories Breakdown + Recently Added & Updated */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Category distribution chart */}
            <div className="rounded-xl border border-border bg-surface-elevated p-6 lg:col-span-5">
              <h2 className="font-display text-base font-semibold text-ink">
                Projects by Category
              </h2>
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
              </div>
            </div>

            {/* Recently Added & Updated */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-xl border border-border bg-surface-elevated p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-ink">Recently Added</h2>
                  <Clock className="h-4 w-4 text-ink-subtle" />
                </div>
                <div className="mt-4 space-y-3">
                  {data.recently_added.length === 0 ? (
                    <p className="text-xs text-ink-muted">No projects added yet.</p>
                  ) : (
                    data.recently_added.map((p) => (
                      <Link
                        key={p.id}
                        to={`/admin/projects/${p.id}/edit`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 hover:border-border-strong transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                            {formatDate(p.created_at)}
                          </p>
                        </div>
                        <StatusBadge status={p.status} />
                      </Link>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-elevated p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-ink">Recently Updated</h2>
                  <Clock className="h-4 w-4 text-ink-subtle" />
                </div>
                <div className="mt-4 space-y-3">
                  {data.recently_updated.length === 0 ? (
                    <p className="text-xs text-ink-muted">No recent updates.</p>
                  ) : (
                    data.recently_updated.map((p) => (
                      <Link
                        key={p.id}
                        to={`/admin/projects/${p.id}/edit`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 hover:border-border-strong transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                            {p.is_published ? "Published" : "Draft"} · {formatDate(p.updated_at)}
                          </p>
                        </div>
                        <StatusBadge status={p.status} />
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity Audit Log */}
          <div className="rounded-xl border border-border bg-surface-elevated p-6">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-accent" />
              <h2 className="font-display text-base font-semibold text-ink">Recent Activity</h2>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border font-mono uppercase tracking-wider text-ink-subtle">
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Target</th>
                    <th className="py-2.5 pr-4">Admin</th>
                    <th className="py-2.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recent_activity.map((log) => (
                    <tr key={log.id} className="hover:bg-surface/60">
                      <td className="py-2.5 pr-4 font-mono text-[11px] font-medium text-ink">
                        {log.action}
                      </td>
                      <td className="py-2.5 pr-4 text-ink-muted">{log.entity_name || log.entity_type}</td>
                      <td className="py-2.5 pr-4 font-mono text-[11px] text-ink-subtle">
                        {log.admin_email}
                      </td>
                      <td className="py-2.5 font-mono text-[11px] text-ink-subtle">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {data.recent_activity.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-ink-muted">
                        No activity logs recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

