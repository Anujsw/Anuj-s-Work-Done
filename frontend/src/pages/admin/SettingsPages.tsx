import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../lib/theme";
import type { ThemeMode, WebsiteSettings } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { MediaPickerModal } from "../../components/admin/MediaPickerModal";
import { ThemeSwitcher } from "../../components/public/ThemeSwitcher";
import { useToast } from "../../components/ui/Toast";

function useAdminSettingsForm() {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .getAdminSettings()
      .then(setSettings)
      .catch((err) => showToast(err instanceof ApiError ? err.detail : "Failed to load settings", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  const save = async (partial: Partial<WebsiteSettings>, successMessage = "Settings saved") => {
    setSaving(true);
    try {
      const updated = await api.updateAdminSettings(partial);
      setSettings(updated);
      showToast(successMessage, "success");
      return updated;
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to save settings", "error");
      return null;
    } finally {
      setSaving(false);
    }
  };

  return { settings, setSettings, loading, saving, save };
}

export function WebsiteSettingsPage() {
  const { settings, setSettings, loading, saving, save } = useAdminSettingsForm();
  const [pickerField, setPickerField] = useState<null | "logo_url" | "favicon_url" | "og_image_url" | "profile_image_url" | "about_image_url">(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await save({
      website_name: settings.website_name,
      website_description: settings.website_description,
      hero_headline: settings.hero_headline,
      hero_description: settings.hero_description,
      footer_tagline: settings.footer_tagline,
      logo_url: settings.logo_url,
      favicon_url: settings.favicon_url,
      profile_image_url: settings.profile_image_url,
      about_image_url: settings.about_image_url,
      seo_title: settings.seo_title,
      seo_description: settings.seo_description,
      og_image_url: settings.og_image_url,
    });
  };

  return (
    <AdminLayout
      title="Website Settings"
      subtitle="Control branding, hero copy, SEO metadata, logo, and social sharing image"
    >
      {loading || !settings ? (
        <p className="text-sm text-ink-muted">Loading settings...</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-ink">Identity & Hero</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink-muted">Website Name</label>
                <input
                  type="text"
                  required
                  value={settings.website_name}
                  onChange={(e) => setSettings({ ...settings, website_name: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Footer Tagline</label>
                <input
                  type="text"
                  value={settings.footer_tagline}
                  onChange={(e) => setSettings({ ...settings, footer_tagline: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">Hero Headline</label>
              <input
                type="text"
                required
                value={settings.hero_headline}
                onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">Hero Description</label>
              <textarea
                rows={3}
                value={settings.hero_description}
                onChange={(e) => setSettings({ ...settings, hero_description: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">Website Description</label>
              <textarea
                rows={2}
                value={settings.website_description}
                onChange={(e) => setSettings({ ...settings, website_description: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-ink">Profile Photographs</h2>
            <p className="text-xs text-ink-muted">
              Upload, replace or remove the hero profile image and the About section image. Changes reflect on the public site after saving.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  ["profile_image_url", "Hero Profile Image", "Primary portrait shown in the hero section"],
                  ["about_image_url", "About Image", "Secondary image shown in the About section"],
                ] as const
              ).map(([field, label, hint]) => (
                <div key={field} className="rounded-xl border border-border bg-bg p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium text-ink">{label}</span>
                      <p className="text-[11px] text-ink-subtle">{hint}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPickerField(field)}
                        className="text-xs text-accent hover:underline"
                      >
                        {settings[field] ? "Replace" : "Select"}
                      </button>
                      {settings[field] && (
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, [field]: "" })}
                          className="text-xs text-rose-500 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  {settings[field] ? (
                    <img
                      src={settings[field]}
                      alt={label}
                      className="h-32 w-full rounded border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-32 items-center justify-center rounded border border-dashed border-border text-[11px] text-ink-subtle">
                      No image selected — upload in Media Library
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-ink">Branding Assets & SEO</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {(
                [
                  ["logo_url", "Logo"],
                  ["favicon_url", "Favicon"],
                  ["og_image_url", "Social Sharing Image"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="rounded-xl border border-border bg-bg p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink">{label}</span>
                    <button
                      type="button"
                      onClick={() => setPickerField(field)}
                      className="text-xs text-accent hover:underline"
                    >
                      Select
                    </button>
                  </div>
                  {settings[field] ? (
                    <img
                      src={settings[field]}
                      alt={label}
                      className="h-20 w-full rounded border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-20 items-center justify-center rounded border border-dashed border-border text-[11px] text-ink-subtle">
                      Not set
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">SEO Title</label>
              <input
                type="text"
                value={settings.seo_title}
                onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted">SEO Description</label>
              <textarea
                rows={2}
                value={settings.seo_description}
                onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-xs font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Website Settings"}</span>
          </button>
        </form>
      )}

      <MediaPickerModal
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        onSelect={(assets) => {
          if (settings && pickerField && assets[0]) {
            setSettings({ ...settings, [pickerField]: assets[0].url });
          }
        }}
      />
    </AdminLayout>
  );
}

export function ThemeSettingsPage() {
  const { settings, setSettings, loading, saving, save } = useAdminSettingsForm();
  const { setTheme, applyDefaultFromSettings } = useTheme();

  const ACCENTS = ["#2563EB", "#0EA5E9", "#7C3AED", "#059669", "#EA580C", "#111317"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const updated = await save(
      {
        default_theme: settings.default_theme,
        accent_color: settings.accent_color,
        allow_theme_toggle: settings.allow_theme_toggle,
      },
      "Theme settings updated"
    );
    if (updated) {
      applyDefaultFromSettings(updated.default_theme as ThemeMode, updated.accent_color);
      setTheme(updated.default_theme as ThemeMode);
    }
  };

  return (
    <AdminLayout
      title="Theme Settings"
      subtitle="Configure Light, Dark, and System appearance defaults and accent color"
    >
      {loading || !settings ? (
        <p className="text-sm text-ink-muted">Loading theme settings...</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-6">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Live Preview Switcher
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Test Light, Dark, and System mode across your browser immediately.
              </p>
              <div className="mt-3">
                <ThemeSwitcher />
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <label className="block text-xs font-medium text-ink-muted">
                Default Public Appearance
              </label>
              <select
                value={settings.default_theme}
                onChange={(e) =>
                  setSettings({ ...settings, default_theme: e.target.value as ThemeMode })
                }
                className="mt-1.5 h-10 w-full max-w-xs rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="system">System Default</option>
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">Accent Color</label>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {ACCENTS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSettings({ ...settings, accent_color: hex })}
                    className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                      settings.accent_color.toLowerCase() === hex.toLowerCase()
                        ? "border-ink ring-2 ring-accent/40"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select accent ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={settings.accent_color}
                  onChange={(e) => setSettings({ ...settings, accent_color: e.target.value })}
                  className="h-8 w-12 cursor-pointer rounded border border-border bg-bg p-0.5"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allow_theme_toggle}
                onChange={(e) =>
                  setSettings({ ...settings, allow_theme_toggle: e.target.checked })
                }
                className="h-4 w-4 accent-accent"
              />
              <span className="text-sm text-ink">
                Allow public visitors to switch themes in the header
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-xs font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Theme Settings"}</span>
          </button>
        </form>
      )}
    </AdminLayout>
  );
}

export function ContactSettingsPage() {
  const { settings, setSettings, loading, saving, save } = useAdminSettingsForm();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await save(
      {
        owner_name: settings.owner_name,
        owner_title: settings.owner_title,
        owner_bio: settings.owner_bio,
        email: settings.email,
        phone: settings.phone,
        linkedin_url: settings.linkedin_url,
        github_url: settings.github_url,
        location: settings.location,
        availability_status: settings.availability_status,
      },
      "Contact information updated"
    );
  };

  return (
    <AdminLayout
      title="Contact Information"
      subtitle="All edits reflect automatically in the public Contact and Footer sections"
    >
      {loading || !settings ? (
        <p className="text-sm text-ink-muted">Loading contact details...</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink-muted">Owner Name</label>
                <input
                  type="text"
                  required
                  value={settings.owner_name}
                  onChange={(e) => setSettings({ ...settings, owner_name: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Role / Headline</label>
                <input
                  type="text"
                  value={settings.owner_title}
                  onChange={(e) => setSettings({ ...settings, owner_title: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Public Email</label>
                <input
                  type="email"
                  required
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Phone Number</label>
                <input
                  type="text"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  placeholder="+91 ..."
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">LinkedIn URL</label>
                <input
                  type="url"
                  value={settings.linkedin_url}
                  onChange={(e) => setSettings({ ...settings, linkedin_url: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">GitHub URL</label>
                <input
                  type="url"
                  value={settings.github_url}
                  onChange={(e) => setSettings({ ...settings, github_url: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Location</label>
                <input
                  type="text"
                  value={settings.location}
                  onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Availability Status</label>
                <input
                  type="text"
                  value={settings.availability_status}
                  onChange={(e) => setSettings({ ...settings, availability_status: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">Short Bio</label>
              <textarea
                rows={3}
                value={settings.owner_bio}
                onChange={(e) => setSettings({ ...settings, owner_bio: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-xs font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Contact Information"}</span>
          </button>
        </form>
      )}
    </AdminLayout>
  );
}

export function ProfileSettingsPage() {
  const { admin, setAdmin } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(admin?.name || "");
  const [email, setEmail] = useState(admin?.email || "");
  const [role, setRole] = useState(admin?.role || "Owner & Administrator");
  const [bio, setBio] = useState(admin?.bio || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (admin) {
      setName(admin.name);
      setEmail(admin.email);
      setRole(admin.role);
      setBio(admin.bio);
    }
  }, [admin]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({ name, email, role, bio });
      setAdmin(updated);
      showToast("Administrator profile updated", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match", "error");
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({ current_password: currentPassword, new_password: newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password changed and other active sessions revoked", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to change password", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminLayout
      title="Profile Settings"
      subtitle="Manage your private administrator account and security credentials"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <form
          onSubmit={handleProfileSave}
          className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-ink">Administrator Account</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-muted">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted">Role</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted">Admin Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-xs font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{savingProfile ? "Saving..." : "Update Profile"}</span>
          </button>
        </form>

        <form
          onSubmit={handlePasswordSave}
          className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-ink">Change Password</h2>
          <div>
            <label className="block text-xs font-medium text-ink-muted">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-muted">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-5 py-2.5 text-xs font-medium text-ink hover:bg-bg disabled:opacity-60"
          >
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}

