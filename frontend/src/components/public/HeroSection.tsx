import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, Mail, MessageCircle, Phone, Sparkles } from "lucide-react";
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
  const ownerName = settings?.owner_name || "Anuj Sanjay Wadnere";
  const email = settings?.email || "";
  const phone = settings?.phone || "";
  const digits = phone.replace(/\D/g, "");
  const telHref = phone.replace(/\s+/g, "");
  const profileImage = settings?.profile_image_url || "";

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-border bg-bg"
    >
      {/* Subtle architectural grid & editorial grain */}
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-[0.32] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      <div className="pointer-events-none absolute inset-0 bg-grain" />

      {/* Ambient animated gradient blobs */}
      <div className="pointer-events-none absolute -top-32 -left-24 h-[26rem] w-[26rem] rounded-full bg-accent/20 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute top-10 right-[-6rem] h-[22rem] w-[22rem] rounded-full bg-purple-500/15 blur-3xl animate-float-slower" />
      <div className="pointer-events-none absolute bottom-[-8rem] left-1/3 h-[18rem] w-[18rem] rounded-full bg-emerald-500/10 blur-3xl animate-float-slow" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-24 lg:px-8 lg:py-32">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={profileImage ? "lg:col-span-7" : "lg:col-span-12"}
          >
            <div className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-elevated px-3 py-1 text-xs font-medium text-ink-muted shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span className="font-mono tracking-wide uppercase">
                {ownerName} — Digital Work Hub
              </span>
            </div>

            <h1 className="mt-7 font-display text-4xl font-bold tracking-tight text-ink sm:text-6xl lg:text-[4.25rem] lg:leading-[1.05]">
              {headline}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-xl sm:leading-relaxed">
              {description}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <button
                type="button"
                onClick={onExploreClick}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-bg shadow-sm transition-all hover:opacity-90 active:scale-[0.98] animate-pulse-glow sm:w-auto"
              >
                <span>Explore My Work</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={onConnectClick}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface-elevated px-5 py-3 text-sm font-medium text-ink transition-all hover:bg-surface active:scale-[0.98] sm:w-auto"
              >
                <span>Let's Connect</span>
                <ArrowDownRight className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>
            </div>

            {(email || phone) && (
              <div className="mt-6 flex flex-wrap gap-2.5 text-xs">
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-ink"
                  >
                    <Mail className="h-3.5 w-3.5 text-accent" />
                    Email
                  </a>
                )}
                {phone && (
                  <a
                    href={`tel:${telHref}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-ink"
                  >
                    <Phone className="h-3.5 w-3.5 text-accent" />
                    Call
                  </a>
                )}
                {phone && (
                  <a
                    href={`https://wa.me/${digits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-ink"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-accent" />
                    WhatsApp
                  </a>
                )}
              </div>
            )}
          </motion.div>

          {profileImage && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="mx-auto max-w-sm">
                <div className="overflow-hidden rounded-3xl border-2 border-border bg-surface-elevated shadow-2xl overflow-hidden">
                  <img
                    src={profileImage}
                    alt={`${ownerName} — profile portrait`}
                    className="aspect-[4/5] w-full object-cover transition-all duration-700 hover:scale-[1.02]"
                    loading="eager"
                  />
                </div>
              </div>
            </motion.div>
          )}
          {/* Animated infinity logo element */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="absolute bottom-4 right-4 flex items-center justify-center"
          >
            <div className="relative">
              <svg
                className="h-16 w-24 animate-infinity-glow"
                viewBox="0 0 100 50"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  className="animate-infinity-draw"
                  d="M25 25c0-8 6-14 14-14s14 6 14 14-6 14-14 14-14-6-14-14 6-14 14-14 14 6 14 14-6 14-14 14-14-6-14-14z"
                />
                <path
                  className="animate-infinity-draw"
                  style={{ animationDelay: "0.5s" }}
                  d="M50 25c0-8 6-14 14-14s14 6 14 14-6 14-14 14-14-6-14-14 6-14 14-14 14 6 14 14-6 14-14 14-14-6-14-14z"
                />
              </svg>
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 font-mono text-[9px] uppercase tracking-widest text-ink-subtle">
                infinity
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}