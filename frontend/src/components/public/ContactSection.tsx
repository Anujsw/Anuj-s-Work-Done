import { motion } from "framer-motion";
import { ArrowUpRight, Github, Linkedin, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { WebsiteSettings } from "../../types";

export function ContactSection({ settings }: { settings?: WebsiteSettings | null }) {
  const ownerName = settings?.owner_name || "Anuj Sanjay Wadnere";
  const ownerTitle = settings?.owner_title || "Full-Stack Builder, AI/ML & IoT Engineer";
  const ownerBio =
    settings?.owner_bio ||
    "Designing and shipping production websites, software products, AI/ML systems, and connected IoT solutions from concept to deployment.";

  const items = [
    settings?.email
      ? {
          label: "Email",
          value: settings.email,
          href: `mailto:${settings.email}`,
          icon: Mail,
          external: false,
        }
      : null,
    settings?.phone
      ? {
          label: "Phone",
          value: settings.phone,
          href: `tel:${settings.phone.replace(/\s+/g, "")}`,
          icon: Phone,
          external: false,
        }
      : null,
    settings?.phone
      ? {
          label: "WhatsApp",
          value: "Chat on WhatsApp",
          href: `https://wa.me/${settings.phone.replace(/\D/g, "")}`,
          icon: MessageCircle,
          external: true,
        }
      : null,
    settings?.linkedin_url
      ? {
          label: "LinkedIn",
          value: "Connect on LinkedIn",
          href: settings.linkedin_url,
          icon: Linkedin,
          external: true,
        }
      : null,
    settings?.github_url
      ? {
          label: "GitHub",
          value: "Explore GitHub Profile",
          href: settings.github_url,
          icon: Github,
          external: true,
        }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    href: string;
    icon: typeof Mail;
    external: boolean;
  }>;

  return (
    <section id="contact" className="border-t border-border bg-surface/50">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-5"
          >
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-subtle">
              Direct Contact
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {ownerName}
            </h2>
            <p className="mt-2 text-sm font-medium text-accent">{ownerTitle}</p>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{ownerBio}</p>

            {(settings?.location || settings?.availability_status) && (
              <div className="mt-6 flex flex-wrap gap-3 text-xs text-ink-subtle">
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
          </motion.div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-7">
            {items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.a
                  key={item.label}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="group flex items-start justify-between rounded-xl border border-border bg-surface-elevated p-4 transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md sm:p-5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-ink-subtle">
                      <Icon className="h-4 w-4 text-accent" />
                      <span>{item.label}</span>
                    </div>
                    <p className="mt-3 text-sm font-medium text-ink break-all">{item.value}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
                </motion.a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

