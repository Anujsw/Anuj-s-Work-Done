import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Activity, ArrowRight, ExternalLink } from "lucide-react";
import { StatusBadge } from "../ui/Primitives";
import type { Project } from "../../types";

export function CurrentlyWorkingOn({ projects }: { projects: Project[] }) {
  if (projects.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-accent">
            <Activity className="h-3.5 w-3.5" />
            <span>Active Focus</span>
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Featured & Currently Working On
          </h2>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, idx) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: idx * 0.05 }}
            className="group flex flex-col justify-between rounded-xl border border-border bg-surface-elevated p-5 transition-all hover:border-border-strong hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={p.status} />
                <span className="font-mono text-[11px] text-ink-subtle">
                  {p.category?.name || "Work"}
                </span>
              </div>
              <Link
                to={`/projects/${p.slug}`}
                className="mt-4 block font-display text-lg font-semibold text-ink group-hover:text-accent transition-colors"
              >
                {p.name}
              </Link>
              <p className="mt-2 line-clamp-2 text-sm text-ink-muted leading-relaxed">
                {p.short_description}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
              <Link
                to={`/projects/${p.slug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-accent transition-colors"
              >
                <span>Inspect</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {p.live_url && (
                <a
                  href={p.live_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                >
                  <span>Live</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

