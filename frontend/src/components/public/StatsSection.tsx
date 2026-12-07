import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import {
  CheckCircle2,
  Code2,
  FolderKanban,
  Github,
  Globe,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import type { WebsiteSettings, WorkStatistics } from "../../types";

function AnimatedCounter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (value === 0) {
      setDisplay(0);
      return;
    }
    const duration = 650;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return <span ref={ref}>{display}</span>;
}

export function StatsSection({
  stats,
  settings,
}: {
  stats: WorkStatistics;
  settings?: WebsiteSettings | null;
}) {
  const ownerName = settings?.owner_name || "Anuj Sanjay Wadnere";
  const ownerTitle = settings?.owner_title || "Full-Stack Builder, AI/ML & IoT Engineer";
  const ownerBio =
    settings?.owner_bio ||
    "Designing and shipping production websites, software products, AI/ML systems, and connected IoT solutions from concept to deployment.";
  const email = settings?.email || "";
  const phone = settings?.phone || "";
  const digits = phone.replace(/\D/g, "");
  const telHref = phone.replace(/\s+/g, "");
  const aboutImage = settings?.about_image_url || "";
  const contactItems = [
    email ? { label: "Email", href: `mailto:${email}`, icon: Mail } : null,
    phone ? { label: "Call", href: `tel:${telHref}`, icon: Phone } : null,
    phone ? { label: "WhatsApp", href: `https://wa.me/${digits}`, icon: MessageCircle } : null,
    settings?.linkedin_url ? { label: "LinkedIn", href: settings.linkedin_url, icon: Linkedin } : null,
    settings?.github_url ? { label: "GitHub", href: settings.github_url, icon: Github } : null,
  ].filter(Boolean) as Array<{ label: string; href: string; icon: typeof Mail }>;
  const cards = [
    {
      label: "Total Projects",
      value: stats.total_projects,
      icon: FolderKanban,
      hint: "Published works in showcase",
    },
    {
      label: "Live Websites",
      value: stats.live_websites,
      icon: Globe,
      hint: "Active production deployments",
    },
    {
      label: "Completed Projects",
      value: stats.completed_projects,
      icon: CheckCircle2,
      hint: "Delivered end-to-end",
    },
    {
      label: "Technologies Used",
      value: stats.technologies_used,
      icon: Code2,
      hint: "Frameworks, languages & tools",
    },
  ];

  return (
    <section id="about" className="border-y border-border bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-subtle">
              By The Numbers
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Live Work Metrics
            </h2>
          </div>
          <p className="text-xs font-mono text-ink-subtle">
            Calculated directly from the live project registry
          </p>
        </div>

        {/* About / profile block */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-4"
          >
            <div className="overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-sm">
              {aboutImage ? (
                <img
                  src={aboutImage}
                  alt={`${ownerName} — about`}
                  className="aspect-[4/5] w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex aspect-[4/5] items-center justify-center border-b border-dashed border-border bg-surface text-center text-xs text-ink-subtle">
                  About image slot — upload in Admin CMS
                </div>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="lg:col-span-8"
          >
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-subtle">
              About
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {ownerName}
            </h3>
            <p className="mt-1 text-sm font-medium text-accent">{ownerTitle}</p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted">{ownerBio}</p>

            {(settings?.location || settings?.availability_status) && (
              <div className="mt-5 flex flex-wrap gap-3 text-xs text-ink-subtle">
                {settings?.location && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {settings.location}
                  </span>
                )}
                {settings?.availability_status && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {settings.availability_status}
                  </span>
                )}
              </div>
            )}

            {contactItems.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2.5">
                {contactItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-border-strong hover:text-accent"
                    >
                      <Icon className="h-3.5 w-3.5 text-accent" />
                      {item.label}
                    </a>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {cards.map((c, idx) => {
            const Icon = c.icon;
            return (
              <motion.div
                key={c.label}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="rounded-xl border border-border bg-surface-elevated p-4 sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">{c.label}</span>
                  <Icon className="h-4 w-4 text-accent" />
                </div>
                <div className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                  <AnimatedCounter value={c.value} />
                </div>
                <p className="mt-1.5 text-xs text-ink-subtle">{c.hint}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

