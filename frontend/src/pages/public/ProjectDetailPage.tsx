import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Github,
  Play,
} from "lucide-react";
import { api } from "../../lib/api";
import { formatBytes, formatDate } from "../../lib/utils";
import type { Project, WebsiteSettings } from "../../types";
import { PublicHeader } from "../../components/public/PublicHeader";
import { PublicFooter } from "../../components/public/PublicFooter";
import { ProjectCard } from "../../components/public/ProjectCard";
import { ProjectPreviewModal } from "../../components/public/ProjectPreviewModal";
import { Skeleton, StatusBadge } from "../../components/ui/Primitives";

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [related, setRelated] = useState<Project[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState<string>("");
  const [previewProject, setPreviewProject] = useState<Project | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.all([api.getPublicProjectBySlug(slug), api.getPublicSettings()])
      .then(([res, siteSettings]) => {
        if (!active) return;
        setProject(res.project);
        setRelated(res.related_projects);
        setSettings(siteSettings);
        const firstImg =
          res.project.cover_image_url ||
          res.project.images?.[0]?.image_url ||
          res.project.thumbnail_url ||
          "";
        setActiveImage(firstImg);
        document.title = `${res.project.name} — ${siteSettings.website_name}`;
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const gallery = project
    ? Array.from(
        new Set(
          [
            project.cover_image_url,
            ...project.images.map((i) => i.image_url),
            project.thumbnail_url,
          ].filter(Boolean)
        )
      )
    : [];

  const groupedTech = project
    ? {
        stack: project.technologies.filter((t) => t.kind === "stack"),
        framework: project.technologies.filter((t) => t.kind === "framework"),
        language: project.technologies.filter((t) => t.kind === "language"),
        tool: project.technologies.filter((t) => t.kind === "tool"),
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <PublicHeader settings={settings} />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="aspect-[16/9] w-full" />
          </div>
        ) : notFound || !project ? (
          <div className="mx-auto max-w-2xl px-4 py-24 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-ink-subtle">404</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-ink">Project not found</h1>
            <p className="mt-3 text-sm text-ink-muted">
              This project may be unpublished, private, or the URL may have changed.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-bg"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Showcase
            </Link>
          </div>
        ) : (
          <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to all work</span>
            </Link>

            {/* Title & Meta */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38 }}
              className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
            >
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={project.status} />
                  {project.category && (
                    <span className="rounded-md border border-border bg-surface px-2.5 py-0.5 font-mono text-xs text-ink-muted">
                      {project.category.name}
                    </span>
                  )}
                  {project.completion_date && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(project.completion_date)}
                    </span>
                  )}
                </div>

                <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
                  {project.name}
                </h1>

                {project.short_description && (
                  <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
                    {project.short_description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {project.live_url && (
                  <a
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-bg hover:opacity-90 transition-opacity"
                  >
                    <span>Visit Live Website</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {project.github_url && (
                  <a
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink hover:border-border-strong transition-colors"
                  >
                    <Github className="h-4 w-4" />
                    <span>GitHub</span>
                  </a>
                )}
                {project.demo_url && (
                  <a
                    href={project.demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink hover:border-border-strong transition-colors"
                  >
                    <Play className="h-4 w-4" />
                    <span>Demo</span>
                  </a>
                )}
                {project.documentation_url && (
                  <a
                    href={project.documentation_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink hover:border-border-strong transition-colors"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>Docs</span>
                  </a>
                )}
              </div>
            </motion.div>

            {/* Large Cover Image + Gallery Thumbnails */}
            {gallery.length > 0 && (
              <div className="mt-10 space-y-3">
                <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                  <img
                    src={activeImage || gallery[0]}
                    alt={project.name}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
                {gallery.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {gallery.map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setActiveImage(url)}
                        className={`relative h-20 w-32 shrink-0 overflow-hidden rounded-lg border transition-all ${
                          (activeImage || gallery[0]) === url
                            ? "border-accent ring-2 ring-accent/30"
                            : "border-border opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${project.name} screenshot ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Video walkthrough if uploaded */}
            {project.video_url && (
              <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
                <video src={project.video_url} controls className="w-full max-h-[520px]" />
              </div>
            )}

            {/* Overview + Tech Stack */}
            <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-8 space-y-8">
                <section>
                  <h2 className="font-display text-xl font-semibold text-ink">Project Overview</h2>
                  <div className="mt-3 whitespace-pre-line text-sm leading-7 text-ink-muted sm:text-base">
                    {project.full_description || project.short_description}
                  </div>
                </section>

                {project.features.length > 0 && (
                  <section>
                    <h2 className="font-display text-xl font-semibold text-ink">Key Features</h2>
                    <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {project.features.map((feat, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated p-3.5 text-sm text-ink"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>

              {/* Right Sidebar: Tech Stack & Source Archive */}
              <aside className="lg:col-span-4 space-y-6">
                <div className="rounded-xl border border-border bg-surface-elevated p-5 space-y-5">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Technology Stack
                  </h3>

                  {groupedTech &&
                    (
                      [
                        ["Technology Stack", groupedTech.stack],
                        ["Frameworks", groupedTech.framework],
                        ["Languages", groupedTech.language],
                        ["Tools & Platforms", groupedTech.tool],
                      ] as const
                    ).map(([label, items]) =>
                      items.length > 0 ? (
                        <div key={label}>
                          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                            {label}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {items.map((item, idx) => (
                              <span
                                key={`${item.name}-${idx}`}
                                className="rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-xs text-ink"
                              >
                                {item.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null
                    )}

                  {project.technologies.length === 0 && (
                    <p className="text-xs text-ink-subtle">No technology tags listed.</p>
                  )}
                </div>

                {project.source_zip_url && (
                  <div className="rounded-xl border border-border bg-surface-elevated p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Archive className="h-4 w-4 text-accent" />
                      <span>Archived Source Bundle</span>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-muted">
                      {project.source_zip_name} ({formatBytes(project.source_zip_size)})
                    </p>
                    <a
                      href={project.source_zip_url}
                      download={project.source_zip_name || undefined}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-border-strong"
                    >
                      Download Archive (.zip)
                    </a>
                  </div>
                )}
              </aside>
            </div>

            {/* Related Projects */}
            {related.length > 0 && (
              <section className="mt-16 border-t border-border pt-12">
                <h2 className="font-display text-2xl font-bold text-ink">Related Projects</h2>
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {related.map((rp, idx) => (
                    <ProjectCard
                      key={rp.id}
                      project={rp}
                      index={idx}
                      onPreview={setPreviewProject}
                    />
                  ))}
                </div>
              </section>
            )}
          </article>
        )}
      </main>

      <PublicFooter settings={settings} />
      <ProjectPreviewModal project={previewProject} onClose={() => setPreviewProject(null)} />
    </div>
  );
}

