import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  PlusCircle,
  Settings,
  Tags,
  UserCog,
  Search,
  Clock,
  BarChart2,
} from "lucide-react";
import { useAuth } from "../../lib/auth";
import { ThemeSwitcher } from "../public/ThemeSwitcher";
import { useToast } from "../ui/Toast";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban, end: true },
  { to: "/admin/projects/new", label: "Add New", icon: PlusCircle },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/media", label: "Media Library", icon: ImageIcon },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart2 },
  { to: "/admin/settings", label: "Website Settings", icon: Settings },
  { to: "/admin/contact", label: "Contact Settings", icon: Phone },
  { to: "/admin/activity", label: "Activity Logs", icon: Clock },
  { to: "/admin/profile", label: "Profile", icon: UserCog },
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

  const handleLogout = async () => {
    await logout();
    showToast("Signed out securely", "info");
    navigate("/admin/login", { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Logo header */}
      <header className="border-b border-border px-5 py-4">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-border-strong bg-accent font-mono text-xs font-bold text-white">
            AW
          </span>
          <div>
            <p className="font-display text-xs font-bold tracking-[0.12em] text-ink uppercase">
              ANUJ'S WORK
            </p>
            <p className="font-mono text-[10px] text-ink-subtle">CMS Workspace</p>
          </div>
        </Link>
      </header>

      {/* Navigation */}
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
                    ? "bg-accent/10 text-accent border border-accent/20"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {/* Logout button */}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-600/10 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Bottom actions */}
      <div className="border-t border-border px-5 py-4 space-y-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-border-strong transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-accent" /> View Public Site
          </span>
          <ExternalLink className="h-3.5 w-3.5 text-ink-subtle" />
        </a>
        <div className="px-1">
          <p className="truncate text-xs font-medium text-ink">{admin?.name || ""}</p>
          <p className="truncate font-mono text-[11px] text-ink-subtle">
            {admin?.email || ""}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-border bg-surface-elevated">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="relative z-10 w-64 bg-surface-elevated border-r border-border"
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-bg/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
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
              {subtitle && (
                <p className="truncate text-xs text-ink-muted">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <div className="hidden sm:flex items-center gap-2">
              {/* Search */}
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5">
                <Search className="h-4 w-4 text-ink-subtle" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-32 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                />
              </div>

              {/* Quick actions */}
              <div className="flex items-center gap-2">
                <Link
                  to="/admin/projects/new"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong hover:bg-surface/80 transition-colors"
                >
                  <PlusCircle className="h-3.5 w-3.5 text-accent" />
                  <span>Project</span>
                </Link>
                <Link
                  to="/admin/media"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong hover:bg-surface/80 transition-colors"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-accent" />
                  <span>Media</span>
                </Link>
              </div>

              {/* Theme switcher */}
              <ThemeSwitcher compact />

              {/* Admin profile */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface/80 transition-colors">
                <div className="h-8 w-8 rounded-full border border-border bg-bg flex items-center justify-center text-xs font-medium text-ink">
                  {admin?.name?.charAt(0) || "A"}
                </div>
                <div className="hidden md:block">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                    {admin?.name || "Admin"}
                  </p>
                  <p className="font-mono text-[10px] text-ink-subtle">
                    {admin?.email?.split("@")[0] || ""}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}