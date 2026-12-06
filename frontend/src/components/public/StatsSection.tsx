import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { CheckCircle2, Code2, FolderKanban, Globe } from "lucide-react";
import type { WorkStatistics } from "../../types";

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

export function StatsSection({ stats }: { stats: WorkStatistics }) {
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

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cards.map((c, idx) => {
            const Icon = c.icon;
            return (
              <motion.div
                key={c.label}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="rounded-xl border border-border bg-surface-elevated p-5 sm:p-6"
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

