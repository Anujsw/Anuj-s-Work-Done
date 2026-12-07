import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Github, X } from "lucide-react";
import { StatusBadge } from "../ui/Primitives";
import type { Project } from "../../types";

export function ProjectPreviewModal({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);

  if (!project) return null;

  const gallery: string[] = [];
  if (project.cover_image_url) gallery.push(project.cover_image_url);
  project.images.forEach((img) => {
    if (img.image_url && !gallery.includes(img.image_url)) {
      gallery.push(img.image_url);
    }
  });
  if (gallery.length === 0 && project.thumbnail_url) {
    gallery.push(project.thumbnail_url);
  }

  const currentIdx = Math.min(slideIdx, Math.max(0, gallery.length - 1));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex items-center gap-3">
              <StatusBadge status={project.status} />
              <span className="font-mono text-xs text-ink-subtle">
                {project.category?.name || "Project"}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink transition-colors"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable content */}
          <div className="overflow-y-auto p-4 sm:p-6">
            {gallery.length > 0 && (
              <div className="relative overflow-hidden rounded-xl border border-border bg-surface">
                <img
                  src={gallery[currentIdx]}
                  alt={`${project.name} preview`}
                  className="aspect-[16/9] w-full object-cover"
                />
                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((currentIdx - 1 + gallery.length) % gallery.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-border bg-bg/85 p-2 text-ink backdrop-blur-sm hover:bg-bg transition-colors"
                      aria-label="Previous screenshot"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((currentIdx + 1) % gallery.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-border bg-bg/85 p-2 text-ink backdrop-blur-sm hover:bg-bg transition-colors"
                      aria-label="Next screenshot"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border bg-bg/85 px-3 py-1 font-mono text-[11px] text-ink backdrop-blur-sm">
                      {currentIdx + 1} / {gallery.length}
                    </div>
                  </>
                )}
              </div>
            )}

            <h3 className="mt-6 font-display text-2xl font-bold text-ink">{project.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {project.short_description}
            </p>
            {project.full_description && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                {project.full_description}
              </p>
            )}

            {project.technologies.length > 0 && (
              <div className="mt-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                  Technologies
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {project.technologies.map((t, i) => (
                    <span
                      key={`${t.name}-${i}`}
                      className="rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-xs text-ink"
                    >
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {project.live_url && (
                <a
                  href={project.live_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg hover:opacity-90 transition-opacity"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-4 py-2 text-xs font-medium text-ink hover:border-border-strong transition-colors"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>GitHub Repository</span>
                </a>
              )}
            </div>

            <Link
              to={`/projects/${project.slug}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink hover:bg-bg transition-colors"
            >
              <span>Full Project Page</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

