import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ExternalLink, Eye, Github, Images, Star, ArrowRight } from "lucide-react";
import { useRef } from "react";
import { StatusBadge } from "../ui/Primitives";
import type { Project } from "../../types";

export function ProjectCard({
  project,
  index = 0,
  onPreview,
}: {
  project: Project;
  index?: number;
  onPreview: (project: Project) => void;
}) {
  const coverSrc = project.cover_image_url || project.thumbnail_url || project.images?.[0]?.image_url || "";
  const screenshotCount = project.images?.length || 0;

  const cardRef = useRef<HTMLElement | null>(null);

  const handleMove = (e: React.MouseEvent) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    cardRef.current?.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    cardRef.current?.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <motion.article
      ref={cardRef as any}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.36, delay: Math.min(index * 0.05, 0.25) }}
      onMouseMove={handleMove}
      style={{ transformStyle: "preserve-3d" }}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated transition-all duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-xl sm:hover:-translate-y-1.5"
    >
      {/* Cursor spotlight glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--accent) 18%, transparent), transparent 62%)",
        }}
      />

      {/* Cover Image with subtle zoom */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={project.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-architectural-grid p-6 text-center">
            <span className="font-mono text-xs uppercase tracking-widest text-ink-subtle">
              {project.category?.name || "Digital Work"}
            </span>
            <span className="mt-2 font-display text-lg font-bold text-ink">{project.name}</span>
          </div>
        )}

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={project.status} />
          {project.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-bg/85 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-600 backdrop-blur-sm dark:text-amber-400">
              <Star className="h-3 w-3 fill-current" />
              Featured
            </span>
          )}
        </div>

        {screenshotCount > 0 && (
          <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md border border-border bg-bg/85 px-2 py-0.5 font-mono text-[11px] text-ink backdrop-blur-sm">
            <Images className="h-3 w-3" />
            <span>{screenshotCount}</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="relative z-10 flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
            {project.category?.name || "Uncategorized"}
          </span>
          {project.completion_date && (
            <span className="font-mono text-[11px] text-ink-subtle">
              {project.completion_date}
            </span>
          )}
        </div>

        <Link
          to={`/projects/${project.slug}`}
          className="mt-2 font-display text-lg font-semibold tracking-tight text-ink hover:text-accent transition-colors"
        >
          {project.name}
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {project.short_description || "Explore full specifications, screenshots, and architecture."}
        </p>

        {/* Technologies */}
        {project.technologies.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 4).map((tech, idx) => (
              <span
                key={`${tech.name}-${idx}`}
                className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-muted transition-colors group-hover:border-border-strong"
              >
                {tech.name}
              </span>
            ))}
            {project.technologies.length > 4 && (
              <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-subtle">
                +{project.technologies.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Actions Footer */}
        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => onPreview(project)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-border-strong transition-all active:scale-95 sm:min-h-0 sm:py-1.5"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>

            <Link
              to={`/projects/${project.slug}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-border-strong transition-all active:scale-95 sm:min-h-0 sm:py-1.5"
            >
              <span>View Project</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-bg hover:opacity-90 transition-all active:scale-95 sm:min-h-0 sm:py-1.5"
              >
                <span>Visit Live Website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub Repository"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-ink-muted hover:border-border-strong hover:text-ink transition-all active:scale-95 sm:min-h-0 sm:py-1.5"
              >
                <Github className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only">GitHub</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}