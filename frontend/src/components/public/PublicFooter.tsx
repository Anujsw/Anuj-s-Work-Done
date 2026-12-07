import { Link } from "react-router-dom";
import { Github, Linkedin, Mail } from "lucide-react";
import type { WebsiteSettings } from "../../types";

export function PublicFooter({ settings }: { settings?: WebsiteSettings | null }) {
  const brand = settings?.website_name || "ANUJ'S WORK";
  const tagline = settings?.footer_tagline || "Built with curiosity. Developed with purpose.";

  return (
    <footer className="border-t border-border bg-bg">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-display text-sm font-bold tracking-[0.14em] text-ink uppercase">
              {brand}
            </span>
            <p className="mt-2 text-sm text-ink-muted">{tagline}</p>
            {(settings?.email || settings?.phone) && (
              <p className="mt-2 text-xs text-ink-subtle break-all">
                {settings?.email && <span>{settings.email}</span>}
                {settings?.email && settings?.phone && <span className="mx-2">·</span>}
                {settings?.phone && <span>{settings.phone}</span>}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-ink-muted">
            <a href="/#home" className="hover:text-ink transition-colors">
              Home
            </a>
            <a href="/#projects" className="hover:text-ink transition-colors">
              Projects
            </a>
            <a href="/#about" className="hover:text-ink transition-colors">
              About
            </a>
            <a href="/#contact" className="hover:text-ink transition-colors">
              Contact
            </a>
            <Link to="/admin/login" className="text-ink-subtle hover:text-ink transition-colors">
              Admin
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {settings?.email && (
              <a
                href={`mailto:${settings.email}`}
                aria-label="Email"
                className="rounded-lg border border-border bg-surface p-2 text-ink-muted hover:border-border-strong hover:text-ink transition-colors"
              >
                <Mail className="h-4 w-4" />
              </a>
            )}
            {settings?.linkedin_url && (
              <a
                href={settings.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="rounded-lg border border-border bg-surface p-2 text-ink-muted hover:border-border-strong hover:text-ink transition-colors"
              >
                <Linkedin className="h-4 w-4" />
              </a>
            )}
            {settings?.github_url && (
              <a
                href={settings.github_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="rounded-lg border border-border bg-surface p-2 text-ink-muted hover:border-border-strong hover:text-ink transition-colors"
              >
                <Github className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-subtle">
          <span>
            © {new Date().getFullYear()} {settings?.owner_name || "Anuj Sanjay Wadnere"}. All rights reserved.
          </span>
          <span className="font-mono">Dynamic Work Showcase Platform</span>
        </div>
      </div>
    </footer>
  );
}

