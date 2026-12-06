import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, Sparkles } from "lucide-react";
import type { WebsiteSettings } from "../../types";

export function HeroSection({
  settings,
  onExploreClick,
  onConnectClick,
}: {
  settings?: WebsiteSettings | null;
  onExploreClick: () => void;
  onConnectClick: () => void;
}) {
  const headline = settings?.hero_headline || "Everything I've Built. One Place.";
  const description =
    settings?.hero_description ||
    "A collection of websites, digital products, experiments, and technology solutions developed by Anuj Sanjay Wadnere.";

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-border bg-bg"
    >
      {/* Subtle architectural grid & editorial grain */}
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-[0.32] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      <div className="pointer-events-none absolute inset-0 bg-grain" />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl"
        >
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-elevated px-3 py-1 text-xs font-medium text-ink-muted shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span className="font-mono tracking-wide uppercase">
              {settings?.owner_name || "Anuj Sanjay Wadnere"} — Digital Work Hub
            </span>
          </div>

          <h1 className="mt-7 font-display text-4xl font-bold tracking-tight text-ink sm:text-6xl lg:text-[4.25rem] lg:leading-[1.05]">
            {headline}
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-xl sm:leading-relaxed">
            {description}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onExploreClick}
              className="group inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-bg shadow-sm transition-all hover:opacity-90 active:scale-[0.98]"
            >
              <span>Explore My Work</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={onConnectClick}
              className="group inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface-elevated px-5 py-3 text-sm font-medium text-ink transition-all hover:bg-surface active:scale-[0.98]"
            >
              <span>Let's Connect</span>
              <ArrowDownRight className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

