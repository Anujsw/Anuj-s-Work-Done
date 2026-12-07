import React from "react";
import {
  AppWindow,
  BrainCircuit,
  Cpu,
  FlaskConical,
  Folder,
  Globe,
  Layers,
  Code2,
  Terminal,
  Sparkles,
  X,
} from "lucide-react";
import type { ProjectStatus } from "../../types";

export function CategoryIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const map: Record<string, React.ComponentType<{ className?: string }>> = {
    Globe,
    AppWindow,
    BrainCircuit,
    Cpu,
    Layers,
    FlaskConical,
    Folder,
    Code2,
    Terminal,
    Sparkles,
  };
  const Icon = map[name] || Folder;
  return <Icon className={className} />;
}

export function StatusBadge({ status }: { status: ProjectStatus | string }) {
  const styles: Record<string, string> = {
    LIVE: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    COMPLETED: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    "IN DEVELOPMENT": "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    "COMING SOON": "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400",
    ARCHIVED: "border-border bg-surface text-ink-subtle",
  };
  const dot: Record<string, string> = {
    LIVE: "bg-emerald-500 animate-pulse",
    COMPLETED: "bg-blue-500",
    "IN DEVELOPMENT": "bg-amber-500",
    "COMING SOON": "bg-purple-500",
    ARCHIVED: "bg-ink-subtle",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide uppercase ${
        styles[status] || styles.COMPLETED
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status] || dot.COMPLETED}`} />
      {status}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-md bg-surface border border-border/50 ${className}`}
    >
      <div className="absolute inset-0 animate-shimmer" />
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border border-border bg-surface-elevated p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
          <button
            onClick={onCancel}
            className="rounded-md p-1 text-ink-subtle hover:bg-surface hover:text-ink transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-border/40 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-all active:scale-[0.98] disabled:opacity-60 ${
              danger ? "bg-rose-600 hover:bg-rose-700" : "bg-accent hover:opacity-90"
            }`}
          >
            {loading ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

