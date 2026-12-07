import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { CategoryIcon } from "../ui/Primitives";
import type { Category } from "../../types";

export function BentoCategories({
  categories,
  selectedSlug,
  onSelectCategory,
}: {
  categories: Category[];
  selectedSlug: string | null;
  onSelectCategory: (slug: string | null) => void;
}) {
  // Asymmetric Bento Grid layout classes for 6 tiles on lg screens
  const spanClasses = [
    "lg:col-span-4",
    "lg:col-span-2",
    "lg:col-span-2",
    "lg:col-span-4",
    "lg:col-span-3",
    "lg:col-span-3",
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-subtle">
            Disciplines & Domains
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Work by Category
          </h2>
        </div>

        {selectedSlug && (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="self-start rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
          >
            Clear category filter
          </button>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {categories.map((cat, idx) => {
          const active = selectedSlug === cat.slug;
          const span = spanClasses[idx % spanClasses.length];
          return (
            <motion.button
              key={cat.id}
              type="button"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
              onClick={() => onSelectCategory(active ? null : cat.slug)}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 sm:p-6 ${span} ${
                active
                  ? "border-accent bg-surface-elevated ring-1 ring-accent/40 shadow-md"
                  : "border-border bg-surface-elevated hover:border-border-strong hover:shadow-sm"
              }`}
            >
              {/* Subtle top accent line */}
              <div
                className="absolute inset-x-0 top-0 h-[2px] opacity-60 transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: cat.accent_color || "var(--accent)" }}
              />

              <div className="flex items-start justify-between gap-4">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors group-hover:border-border-strong"
                  style={{ color: cat.accent_color || "var(--accent)" }}
                >
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-border bg-surface px-2.5 py-0.5 font-mono text-xs font-medium text-ink-muted">
                    {cat.project_count} {cat.project_count === 1 ? "project" : "projects"}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
                </div>
              </div>

              <div className="mt-7">
                <h3 className="font-display text-lg font-semibold text-ink">{cat.name}</h3>
                {cat.description && (
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                    {cat.description}
                  </p>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

