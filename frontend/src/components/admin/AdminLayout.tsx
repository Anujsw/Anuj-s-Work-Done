import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  FileEdit,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Phone,
  PlusCircle,
  Send,
  Settings,
  Tags,
  UserCog,
  X,
} from "lucide-react";
import { useAuth } from "../../lib/auth";
import { ThemeSwitcher } from "../public/ThemeSwitcher";
import { useToast } from "../ui/Toast";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/projects", label: "All Projects", icon: FolderKanban, end: true },
  { to: "/admin/projects/new", label: "Add New Project", icon: PlusCircle },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/media", label: "Media Library", icon: ImageIcon },
  { to: "/admin/drafts", label: "Drafts", icon: FileEdit },
  { to: "/admin/published", label: "Published Projects", icon: Send },
  { to: "/admin/settings", label: "Website Settings", icon: Settings },
  { to: "/admin/theme", label: "Theme Settings", icon: Palette },
  { to: "/admin/contact", label: "Contact Information", icon: Phone },
  { to: "/admin/profile", label: "Profile Settings", icon: UserCog },
];

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { admin, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !admin) {
      navigate("/admin/login", { replace: true });
    }
  }, [admin, loading, navigate]);

  if (loading || !admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-ink-muted text-sm">
        Verifying administrator session...
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    showToast("Signed out securely", "info");
    navigate("/admin/login", { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-border-strong bg-surface font-mono text-xs font-bold text-ink">
            AW
          </span>
          <div>
            <p className="font-display text-xs font-bold tracking-[0.12em] text-ink uppercase">
              ANUJ'S WORK
            </p>
            <p className="font-mono text-[10px] text-ink-subtle">CMS Workspace</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-ink-muted lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin sidebar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-ink text-bg shadow-sm"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      <div className="border-t border-border p-4 space-y-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-border-strong transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-accent" />
            View Public Site
          </span>
          <ExternalLink className="h-3.5 w-3.5 text-ink-subtle" />
        </a>
        <div className="px-1">
          <p className="truncate text-xs font-medium text-ink">{admin.name}</p>
          <p className="truncate font-mono text-[11px] text-ink-subtle">{admin.email}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface-elevated lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 bg-surface-elevated border-r border-border">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-bg/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-border bg-surface p-2 text-ink lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-ink sm:text-xl">
                {title}
              </h1>
              {subtitle && <p className="truncate text-xs text-ink-muted">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <div className="hidden sm:block">
              <ThemeSwitcher compact />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

