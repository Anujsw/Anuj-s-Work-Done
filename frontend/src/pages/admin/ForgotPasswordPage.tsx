import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound } from "lucide-react";
import { api, ApiError } from "../../lib/api";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setSentMessage(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to submit recovery request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-bg px-4 py-12 text-ink">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/admin/login"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <div className="rounded-2xl border border-border bg-surface-elevated p-7 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-accent">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-ink">Password Recovery</h1>
              <p className="text-xs text-ink-muted">Request a secure time-limited reset link</p>
            </div>
          </div>

          {sentMessage ? (
            <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-600 dark:text-emerald-400">
              {sentMessage}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-ink-muted">Administrator Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered admin email"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 w-full rounded-lg bg-ink text-sm font-medium text-bg hover:opacity-90 disabled:opacity-60"
              >
                {submitting ? "Dispatching..." : "Send Recovery Instructions"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

