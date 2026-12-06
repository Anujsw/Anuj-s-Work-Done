import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { api, ApiError } from "../../lib/api";

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      await api.resetPassword({ token: token.trim(), new_password: newPassword });
      setDone(true);
      setTimeout(() => navigate("/admin/login"), 1800);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to reset password");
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
          <h1 className="font-display text-lg font-bold text-ink">Set New Admin Password</h1>
          {done ? (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-500">
              <CheckCircle2 className="h-4 w-4" />
              <span>Password updated. Redirecting to login...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-ink-muted">Recovery Token</label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">New Password (min 8 chars)</label>
                <div className="relative mt-1.5">
                  <input
                    type={showPwd ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border bg-bg pl-3 pr-10 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Confirm New Password</label>
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 w-full rounded-lg bg-ink text-sm font-medium text-bg hover:opacity-90 disabled:opacity-60"
              >
                {submitting ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

