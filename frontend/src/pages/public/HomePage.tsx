import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { api } from "../../lib/api";
import { useTheme } from "../../lib/theme";
import type { Project, PublicBootstrap, ThemeMode } from "../../types";
import { PublicHeader } from "../../components/public/PublicHeader";
import { HeroSection } from "../../components/public/HeroSection";
import { BentoCategories } from "../../components/public/BentoCategories";
import { ProjectCard } from "../../components/public/ProjectCard";
import { ProjectPreviewModal } from "../../components/public/ProjectPreviewModal";
import { StatsSection } from "../../components/public/StatsSection";
import { CurrentlyWorkingOn } from "../../components/public/CurrentlyWorkingOn";
import { ContactSection } from "../../components/public/ContactSection";
import { PublicFooter } from "../../components/public/PublicFooter";
import { BackToTop } from "../../components/public/BackToTop";
import { Skeleton } from "../../components/ui/Primitives";

export function HomePage() {
  const [data, setData] = useState<PublicBootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"order" | "newest" | "name">("order");
  const [previewProject, setPreviewProject] = useState<Project | null>(null);

  const { applyDefaultFromSettings } = useTheme();

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPublicBootstrap()
      .then((res) => {
        if (!active) return;
        setData(res);
        applyDefaultFromSettings(res.settings.default_theme as ThemeMode, res.settings.accent_color);
        if (res.settings.seo_title) document.title = res.settings.seo_title;
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load showcase");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProjects = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = data.projects.filter((p) => {
      if (selectedCategorySlug && p.category?.slug !== selectedCategorySlug) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (q) {
        const hay = [
          p.name,
          p.short_description,
          p.category?.name || "",
          ...p.technologies.map((t) => t.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...list].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    if (sortBy === "name") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [data, selectedCategorySlug, statusFilter, searchQuery, sortBy]);

  const handleSelectCategory = (slug: string | null) => {
    setSelectedCategorySlug(slug);
    if (slug) {
      document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <PublicHeader settings={data?.settings} />

      <main className="flex-1">
        <HeroSection
          settings={data?.settings}
          onExploreClick={() => document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" })}
          onConnectClick={() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" })}
        />

        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <Skeleton className="h-44 lg:col-span-4" />
              <Skeleton className="h-44 lg:col-span-2" />
              <Skeleton className="h-44 lg:col-span-2" />
              <Skeleton className="h-44 lg:col-span-4" />
            </div>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-3xl px-4 py-16 text-center">
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-500">
              {error}
            </p>
          </div>
        ) : data ? (
          <>
            <BentoCategories
              categories={data.categories}
              selectedSlug={selectedCategorySlug}
              onSelectCategory={handleSelectCategory}
            />

            {/* Project Showcase */}
            <section id="projects" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-subtle">
                    Curated Registry
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    Selected Work & Products
                  </h2>
                </div>

                {/* Filters & Search */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="relative w-full sm:w-64 sm:flex-none">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search projects or tech..."
                      className="h-10 w-full rounded-lg border border-border bg-surface-elevated pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none sm:h-9"
                    />
                  </div>

                  <div className="inline-flex w-full items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 h-10 sm:w-auto sm:h-9">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-ink-subtle" />
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      aria-label="Filter by status"
                      className="w-full bg-transparent text-xs font-medium text-ink focus:outline-none sm:w-auto"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="LIVE">LIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="IN DEVELOPMENT">IN DEVELOPMENT</option>
                      <option value="COMING SOON">COMING SOON</option>
                    </select>
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "order" | "newest" | "name")}
                    aria-label="Sort projects"
                    className="h-10 w-full rounded-lg border border-border bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none sm:h-9 sm:w-auto"
                  >
                    <option value="order">Curated Order</option>
                    <option value="newest">Newest First</option>
                    <option value="name">Alphabetical</option>
                  </select>
                </div>
              </div>

              {/* Active category pill */}
              {selectedCategorySlug && (
                <div className="mt-5 flex items-center gap-2 text-xs text-ink-muted">
                  <span>Filtering by category:</span>
                  <span className="rounded-md border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-medium text-accent">
                    {data.categories.find((c) => c.slug === selectedCategorySlug)?.name || selectedCategorySlug}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategorySlug(null)}
                    className="underline hover:text-ink"
                  >
                    Reset
                  </button>
                </div>
              )}

              {filteredProjects.length === 0 ? (
                <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
                  <p className="font-display text-lg font-semibold text-ink">
                    {data.projects.length === 0
                      ? "No published projects yet"
                      : "No projects match the current filters"}
                  </p>
                  <p className="mt-2 text-sm text-ink-muted">
                    {data.projects.length === 0
                      ? "Projects published from the private Admin CMS will appear here automatically."
                      : "Try clearing your search query or switching category and status filters."}
                  </p>
                  {(selectedCategorySlug || statusFilter !== "ALL" || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategorySlug(null);
                        setStatusFilter("ALL");
                        setSearchQuery("");
                      }}
                      className="mt-5 rounded-lg border border-border bg-surface-elevated px-4 py-2 text-xs font-medium text-ink hover:border-border-strong"
                    >
                      Reset All Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredProjects.map((proj, idx) => (
                    <ProjectCard
                      key={proj.id}
                      project={proj}
                      index={idx}
                      onPreview={setPreviewProject}
                    />
                  ))}
                </div>
              )}
            </section>

            <StatsSection stats={data.stats} settings={data.settings} />
            <CurrentlyWorkingOn projects={data.currently_working_on} />
            <ContactSection settings={data.settings} />
          </>
        ) : null}
      </main>

      <PublicFooter settings={data?.settings} />

      <BackToTop />

      <ProjectPreviewModal
        project={previewProject}
        onClose={() => setPreviewProject(null)}
      />
    </div>
  );
}

