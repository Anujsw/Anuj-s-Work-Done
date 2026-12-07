import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Lock, Menu, X } from "lucide-react";
import { ThemeSwitcher } from "./ThemeSwitcher";
import type { WebsiteSettings } from "../../types";

export function PublicHeader({ settings }: { settings?: WebsiteSettings | null }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();

  useEffect(() => {
    const update = () => {
      const h = document.documentElement;
      const scrolled = h.scrollTop || document.body.scrollTop;
      const total = h.scrollHeight - h.clientHeight;
      setScrollProgress(total > 0 ? Math.min(1, scrolled / total) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const navigate = useNavigate();

  const brandName = settings?.website_name || "ANUJ'S WORK";
  const allowToggle = settings?.allow_theme_toggle ?? true;

  const navLinks = [
    { label: "Home", href: "/#home", sectionId: "home" },
    { label: "Projects", href: "/#projects", sectionId: "projects" },
    { label: "About", href: "/#about", sectionId: "about" },
    { label: "Contact", href: "/#contact", sectionId: "contact" },
  ];

  const handleNavClick = (sectionId: string) => {
    setDrawerOpen(false);
    if (location.pathname !== "/") {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 120);
      return;
    }
    if (sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-bg/85 backdrop-blur-md">
        <div
          className="absolute bottom-0 left-0 h-[2px] bg-accent transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress * 100}%` }}
        />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Brand */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group flex items-center gap-2.5"
          >
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt={brandName}
                className="h-7 w-7 rounded-md object-cover border border-border"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-border-strong bg-surface-elevated font-mono text-xs font-semibold text-ink transition-transform group-hover:scale-105">
                AW
              </span>
            )}
            <span className="font-display text-sm font-bold tracking-[0.12em] text-ink uppercase">
              {brandName}
            </span>
          </Link>

          {/* Right: Navigation + Theme + Drawer Button */}
          <div className="flex items-center gap-2 sm:gap-5">
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
              {navLinks.map((item) => (
                <button
                  key={item.sectionId}
                  type="button"
                  onClick={() => handleNavClick(item.sectionId)}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface hover:text-ink transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {allowToggle && (
              <div className="hidden sm:block">
                <ThemeSwitcher />
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-border-strong transition-colors sm:h-9"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="fixed inset-y-0 right-0 z-50 flex w-[88%] max-w-sm flex-col border-l border-border bg-bg p-5 shadow-2xl sm:p-6"
              aria-label="Navigation drawer"
            >
              <div className="flex items-center justify-between border-b border-border pb-4">
                <span className="font-display text-xs font-bold tracking-[0.14em] text-ink uppercase">
                  {brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink transition-colors"
                  aria-label="Close navigation menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 flex flex-col gap-1">
                {navLinks.map((item) => (
                  <button
                    key={item.sectionId}
                    type="button"
                    onClick={() => handleNavClick(item.sectionId)}
                    className="flex items-center justify-between rounded-lg px-3 py-3 text-left text-base font-medium text-ink hover:bg-surface transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-4 w-4 text-ink-subtle" />
                  </button>
                ))}
              </div>

              {allowToggle && (
                <div className="mt-6 border-t border-border pt-5">
                  <p className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                    Appearance
                  </p>
                  <ThemeSwitcher />
                </div>
              )}

              <div className="mt-auto border-t border-border pt-5 flex flex-col gap-3">
                <Link
                  to="/admin/login"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs font-medium text-ink-muted hover:border-border-strong hover:text-ink transition-colors"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Admin Workspace
                </Link>
                <p className="text-center text-[11px] text-ink-subtle">
                  {settings?.owner_name || "Anuj Sanjay Wadnere"}
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

