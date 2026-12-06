import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Eye,
  Film,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { formatBytes, slugify } from "../../lib/utils";
import type {
  Category,
  MediaAsset,
  Project,
  ProjectImage,
  ProjectPayload,
  ProjectStatus,
  ProjectVisibility,
  TechKind,
  TechnologyItem,
} from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { MediaPickerModal } from "../../components/admin/MediaPickerModal";
import { ProjectPreviewModal } from "../../components/public/ProjectPreviewModal";
import { useToast } from "../../components/ui/Toast";

function TechChipSection({
  title,
  kind,
  items,
  suggestions,
  onAdd,
  onRemove,
}: {
  title: string;
  kind: TechKind;
  items: TechnologyItem[];
  suggestions: string[];
  onAdd: (name: string, kind: TechKind) => void;
  onRemove: (name: string, kind: TechKind) => void;
}) {
  const [input, setInput] = useState("");
  const kindItems = items.filter((t) => t.kind === kind);

  const handleAdd = () => {
    const cleaned = input.trim();
    if (!cleaned) return;
    onAdd(cleaned, kind);
    setInput("");
  };

  return (
    <div className="rounded-xl border border-border bg-bg p-4">
      <label className="block text-xs font-semibold text-ink">{title}</label>
      <div className="mt-2 flex gap-2">
        <input
          type="text"
          value={input}
          list={`tech-suggestions-${kind}`}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={`Add ${title.toLowerCase()} & press Enter...`}
          className="h-9 flex-1 rounded-lg border border-border bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
        />
        <datalist id={`tech-suggestions-${kind}`}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-elevated px-3 text-xs font-medium text-ink hover:border-border-strong"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {kindItems.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {kindItems.map((t) => (
            <span
              key={`${t.kind}-${t.name}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1 font-mono text-xs text-ink"
            >
              <span>{t.name}</span>
              <button
                type="button"
                onClick={() => onRemove(t.name, kind)}
                className="text-ink-subtle hover:text-rose-500"
                aria-label={`Remove ${t.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [techSuggestions, setTechSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);

  const [liveUrl, setLiveUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [documentationUrl, setDocumentationUrl] = useState("");

  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [images, setImages] = useState<ProjectImage[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [sourceZipUrl, setSourceZipUrl] = useState("");
  const [sourceZipName, setSourceZipName] = useState("");
  const [sourceZipSize, setSourceZipSize] = useState(0);

  const [technologies, setTechnologies] = useState<TechnologyItem[]>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState("");

  const [status, setStatus] = useState<ProjectStatus>("LIVE");
  const [isFeatured, setIsFeatured] = useState(false);
  const [visibility, setVisibility] = useState<ProjectVisibility>("public");
  const [displayOrder, setDisplayOrder] = useState(0);
  const [completionDate, setCompletionDate] = useState("");

  // Upload & modals state
  const [pickerTarget, setPickerTarget] = useState<null | "thumbnail" | "cover" | "screenshots">(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [cats, suggestions] = await Promise.all([
          api.getAdminCategories(),
          api.getTechSuggestions(),
        ]);
        if (!active) return;
        setCategories(cats);
        setTechSuggestions(suggestions);

        if (id) {
          const proj = await api.getAdminProject(Number(id));
          if (!active) return;
          setName(proj.name);
          setSlug(proj.slug);
          setSlugTouched(true);
          setShortDescription(proj.short_description);
          setFullDescription(proj.full_description);
          setCategoryId(proj.category_id);
          setLiveUrl(proj.live_url);
          setGithubUrl(proj.github_url);
          setDemoUrl(proj.demo_url);
          setDocumentationUrl(proj.documentation_url);
          setThumbnailUrl(proj.thumbnail_url);
          setCoverImageUrl(proj.cover_image_url);
          setImages(proj.images || []);
          setVideoUrl(proj.video_url);
          setSourceZipUrl(proj.source_zip_url);
          setSourceZipName(proj.source_zip_name);
          setSourceZipSize(proj.source_zip_size || 0);
          setTechnologies(proj.technologies || []);
          setFeatures(proj.features || []);
          setStatus(proj.status as ProjectStatus);
          setIsFeatured(proj.is_featured);
          setVisibility(proj.visibility as ProjectVisibility);
          setDisplayOrder(proj.display_order);
          setCompletionDate(proj.completion_date || "");
        } else if (cats.length > 0) {
          setCategoryId(cats[0].id);
        }
      } catch (err) {
        showToast(err instanceof ApiError ? err.detail : "Failed to load project editor", "error");
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [id, showToast]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const addTech = (techName: string, kind: TechKind) => {
    setTechnologies((prev) => {
      if (prev.some((t) => t.kind === kind && t.name.toLowerCase() === techName.toLowerCase())) {
        return prev;
      }
      return [...prev, { name: techName, kind, display_order: prev.length }];
    });
  };

  const removeTech = (techName: string, kind: TechKind) => {
    setTechnologies((prev) => prev.filter((t) => !(t.kind === kind && t.name === techName)));
  };

  const handleDirectUpload = async (
    files: File[],
    kind: "image" | "video" | "archive",
    target: "thumbnail" | "cover" | "screenshots" | "video" | "archive"
  ) => {
    if (!files.length) return;
    setUploadProgress(0);
    try {
      const assets = await api.uploadMediaWithProgress(files, {
        kind,
        projectId: id ? Number(id) : null,
        onProgress: setUploadProgress,
      });
      if (target === "thumbnail" && assets[0]) {
        setThumbnailUrl(assets[0].url);
      } else if (target === "cover" && assets[0]) {
        setCoverImageUrl(assets[0].url);
        if (!thumbnailUrl) setThumbnailUrl(assets[0].url);
      } else if (target === "screenshots") {
        setImages((prev) => [
          ...prev,
          ...assets.map((a, idx) => ({
            media_asset_id: a.id,
            image_url: a.url,
            caption: "",
            display_order: prev.length + idx,
          })),
        ]);
      } else if (target === "video" && assets[0]) {
        setVideoUrl(assets[0].url);
      } else if (target === "archive" && assets[0]) {
        setSourceZipUrl(assets[0].url);
        setSourceZipName(assets[0].original_filename);
        setSourceZipSize(assets[0].size_bytes);
      }
      showToast("Media uploaded to persistent storage", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Upload failed", "error");
    } finally {
      setUploadProgress(null);
    }
  };

  const handlePickerSelect = (assets: MediaAsset[]) => {
    if (!assets.length) return;
    if (pickerTarget === "thumbnail") {
      setThumbnailUrl(assets[0].url);
    } else if (pickerTarget === "cover") {
      setCoverImageUrl(assets[0].url);
      if (!thumbnailUrl) setThumbnailUrl(assets[0].url);
    } else if (pickerTarget === "screenshots") {
      setImages((prev) => [
        ...prev,
        ...assets.map((a, idx) => ({
          media_asset_id: a.id,
          image_url: a.url,
          caption: "",
          display_order: prev.length + idx,
        })),
      ]);
    }
  };

  const buildPayload = (publish: boolean): ProjectPayload => ({
    name: name.trim(),
    slug: slug.trim() || undefined,
    short_description: shortDescription.trim(),
    full_description: fullDescription.trim(),
    category_id: categoryId,
    live_url: liveUrl.trim(),
    github_url: githubUrl.trim(),
    demo_url: demoUrl.trim(),
    documentation_url: documentationUrl.trim(),
    thumbnail_url: thumbnailUrl.trim(),
    cover_image_url: coverImageUrl.trim(),
    video_url: videoUrl.trim(),
    source_zip_url: sourceZipUrl.trim(),
    source_zip_name: sourceZipName.trim(),
    source_zip_size: sourceZipSize,
    status,
    is_published: publish,
    is_featured: isFeatured,
    visibility,
    display_order: Number(displayOrder) || 0,
    completion_date: completionDate || null,
    features,
    technologies: technologies.map((t, idx) => ({ ...t, display_order: idx })),
    images: images.map((img, idx) => ({ ...img, display_order: idx })),
  });

  const handleSubmit = async (publish: boolean) => {
    if (!name.trim()) {
      showToast("Project Name is required", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload(publish);
      if (isEditing && id) {
        await api.updateProject(Number(id), payload);
        showToast(
          publish ? "Project updated and published to public site!" : "Project saved as draft",
          "success"
        );
      } else {
        await api.createProject(payload);
        showToast(
          publish ? "Project created and published to public site!" : "Project saved as draft",
          "success"
        );
      }
      navigate(publish ? "/admin/published" : "/admin/drafts");
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to save project", "error");
    } finally {
      setSaving(false);
    }
  };

  const previewSnapshot: Project = {
    id: Number(id) || 0,
    name: name || "Untitled Project",
    slug: slug || "untitled-project",
    short_description: shortDescription,
    full_description: fullDescription,
    category_id: categoryId,
    category: categories.find((c) => c.id === categoryId) || null,
    live_url: liveUrl,
    github_url: githubUrl,
    demo_url: demoUrl,
    documentation_url: documentationUrl,
    thumbnail_url: thumbnailUrl,
    cover_image_url: coverImageUrl,
    video_url: videoUrl,
    source_zip_url: sourceZipUrl,
    source_zip_name: sourceZipName,
    source_zip_size: sourceZipSize,
    status,
    is_published: false,
    is_featured: isFeatured,
    visibility,
    display_order: displayOrder,
    completion_date: completionDate || null,
    features,
    technologies,
    images,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: null,
  };

  return (
    <AdminLayout
      title={isEditing ? "Edit Project" : "Add New Project"}
      subtitle="Add once in Admin → automatically synced to the public website upon publishing"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink hover:border-border-strong"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview Project</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink hover:border-border-strong disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save as Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Publish Project"}</span>
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="py-16 text-center text-sm text-ink-muted">Loading project form...</div>
      ) : (
        <div className="mx-auto max-w-5xl space-y-8 pb-12">
          {uploadProgress !== null && (
            <div className="rounded-xl border border-accent/40 bg-accent/10 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-ink">
                <span>Uploading media to persistent storage...</span>
                <span className="font-mono">{uploadProgress}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full bg-accent transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* 1. BASIC INFORMATION */}
          <section className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-ink border-b border-border pb-3">
              1. Basic Information
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink-muted">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Neural Telemetry Studio"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted">
                  Project Slug (auto-generated, editable)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="neural-telemetry-studio"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">
                Project Category
              </label>
              <select
                value={categoryId ?? ""}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">
                Short Description (shown on cards)
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Concise 1-2 sentence summary of what this project does..."
                className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted">
                Full Description (shown on detail page)
              </label>
              <textarea
                rows={6}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Architecture, problem solved, technical highlights, and outcomes..."
                className="mt-1.5 w-full rounded-lg border border-border bg-bg p-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </section>

          {/* 2. WEBSITE & EXTERNAL INFORMATION (Workflow A) */}
          <section className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-5">
            <div className="border-b border-border pb-3">
              <h2 className="font-display text-base font-semibold text-ink">
                2. Website & External URLs
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Enter your live deployment URL so visitors can open the external website directly in a new tab.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink-muted">Live Website URL</label>
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://your-live-project.com"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">GitHub Repository URL</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">Demo URL</label>
                <input
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://demo.your-project.com"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted">
                  Optional Documentation URL
                </label>
                <input
                  type="url"
                  value={documentationUrl}
                  onChange={(e) => setDocumentationUrl(e.target.value)}
                  placeholder="https://docs.your-project.com"
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 3. VISUAL MEDIA & OPTIONAL SOURCE ARCHIVE */}
          <section className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-6">
            <h2 className="font-display text-base font-semibold text-ink border-b border-border pb-3">
              3. Visual Media & Source Archive
            </h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Thumbnail */}
              <div className="rounded-xl border border-border bg-bg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Project Thumbnail</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerTarget("thumbnail")}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Media Library
                    </button>
                    <label className="cursor-pointer rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleDirectUpload(Array.from(e.target.files || []), "image", "thumbnail")
                        }
                      />
                    </label>
                  </div>
                </div>
                {thumbnailUrl ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-border">
                    <img src={thumbnailUrl} alt="Thumbnail" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl("")}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center rounded-lg border border-dashed border-border text-xs text-ink-subtle">
                    <ImageIcon className="mr-2 h-4 w-4" /> No thumbnail uploaded
                  </div>
                )}
              </div>

              {/* Cover Image */}
              <div className="rounded-xl border border-border bg-bg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Cover Image</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerTarget("cover")}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Media Library
                    </button>
                    <label className="cursor-pointer rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleDirectUpload(Array.from(e.target.files || []), "image", "cover")
                        }
                      />
                    </label>
                  </div>
                </div>
                {coverImageUrl ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-border">
                    <img src={coverImageUrl} alt="Cover" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setCoverImageUrl("")}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center rounded-lg border border-dashed border-border text-xs text-ink-subtle">
                    <ImageIcon className="mr-2 h-4 w-4" /> No cover image uploaded
                  </div>
                )}
              </div>
            </div>

            {/* Multiple Screenshots */}
            <div className="rounded-xl border border-border bg-bg p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-ink">
                    Project Screenshots ({images.length})
                  </span>
                  <p className="text-[11px] text-ink-muted">
                    Upload multiple screenshots for the project gallery and preview carousel.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerTarget("screenshots")}
                    className="rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong"
                  >
                    Pick from Library
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-medium text-bg hover:opacity-90">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Multiple</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) =>
                        handleDirectUpload(Array.from(e.target.files || []), "image", "screenshots")
                      }
                    />
                  </label>
                </div>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.image_url}-${idx}`}
                      className="overflow-hidden rounded-lg border border-border bg-surface-elevated"
                    >
                      <div className="relative aspect-[16/10] bg-surface">
                        <img
                          src={img.image_url}
                          alt={img.caption || `Screenshot ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute right-2 top-2 flex items-center gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...images];
                                [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                setImages(copy);
                              }}
                              className="rounded bg-black/70 p-1 text-white"
                              title="Move left"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                          )}
                          {idx < images.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...images];
                                [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                                setImages(copy);
                              }}
                              className="rounded bg-black/70 p-1 text-white"
                              title="Move right"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setImages(images.filter((_, i) => i !== idx))}
                            className="rounded bg-rose-600 p-1 text-white"
                            title="Remove"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={img.caption}
                        onChange={(e) => {
                          const copy = [...images];
                          copy[idx] = { ...copy[idx], caption: e.target.value };
                          setImages(copy);
                        }}
                        placeholder="Optional caption..."
                        className="w-full border-t border-border bg-transparent px-3 py-2 text-xs text-ink focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video + Source ZIP (Workflow B) */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-bg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Film className="h-3.5 w-3.5 text-accent" />
                    Project Video (Optional)
                  </span>
                  <label className="cursor-pointer rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink">
                    Upload MP4/WebM
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={(e) =>
                        handleDirectUpload(Array.from(e.target.files || []), "video", "video")
                      }
                    />
                  </label>
                </div>
                {videoUrl ? (
                  <div className="space-y-2">
                    <video src={videoUrl} controls className="w-full rounded-lg border border-border max-h-44" />
                    <button
                      type="button"
                      onClick={() => setVideoUrl("")}
                      className="text-xs text-rose-500 hover:underline"
                    >
                      Remove video
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-ink-subtle">No walkthrough video uploaded (max 100 MB).</p>
                )}
              </div>

              <div className="rounded-xl border border-border bg-bg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Archive className="h-3.5 w-3.5 text-accent" />
                    Source Files Archive (.zip, Optional)
                  </span>
                  <label className="cursor-pointer rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink">
                    Upload ZIP
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      className="hidden"
                      onChange={(e) =>
                        handleDirectUpload(Array.from(e.target.files || []), "archive", "archive")
                      }
                    />
                  </label>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-subtle">
                  Archived securely for documentation or download only. Uploaded archives are never executed and do not deploy a live website.
                </p>
                {sourceZipUrl && (
                  <div className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs">
                    <span className="truncate font-mono text-ink">
                      {sourceZipName} ({formatBytes(sourceZipSize)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSourceZipUrl("");
                        setSourceZipName("");
                        setSourceZipSize(0);
                      }}
                      className="text-rose-500 hover:underline ml-2"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 4. TECHNOLOGIES & FEATURES */}
          <section className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Layers className="h-4 w-4 text-accent" />
              <h2 className="font-display text-base font-semibold text-ink">
                4. Technologies & Key Features
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TechChipSection
                title="Technology Stack"
                kind="stack"
                items={technologies}
                suggestions={techSuggestions}
                onAdd={addTech}
                onRemove={removeTech}
              />
              <TechChipSection
                title="Frameworks"
                kind="framework"
                items={technologies}
                suggestions={techSuggestions}
                onAdd={addTech}
                onRemove={removeTech}
              />
              <TechChipSection
                title="Programming Languages"
                kind="language"
                items={technologies}
                suggestions={techSuggestions}
                onAdd={addTech}
                onRemove={removeTech}
              />
              <TechChipSection
                title="Tools & Platforms"
                kind="tool"
                items={technologies}
                suggestions={techSuggestions}
                onAdd={addTech}
                onRemove={removeTech}
              />
            </div>

            {/* Key Features */}
            <div className="rounded-xl border border-border bg-bg p-4">
              <label className="block text-xs font-semibold text-ink">Key Features</label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const v = featureInput.trim();
                      if (v) {
                        setFeatures((prev) => [...prev, v]);
                        setFeatureInput("");
                      }
                    }
                  }}
                  placeholder="Add a key feature & press Enter..."
                  className="h-9 flex-1 rounded-lg border border-border bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const v = featureInput.trim();
                    if (v) {
                      setFeatures((prev) => [...prev, v]);
                      setFeatureInput("");
                    }
                  }}
                  className="rounded-lg border border-border bg-surface-elevated px-3 text-xs font-medium text-ink"
                >
                  Add
                </button>
              </div>
              {features.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {features.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs text-ink"
                    >
                      <span>{f}</span>
                      <button
                        type="button"
                        onClick={() => setFeatures(features.filter((_, idx) => idx !== i))}
                        className="text-ink-subtle hover:text-rose-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* 5. PROJECT CONFIGURATION */}
          <section className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-ink border-b border-border pb-3">
              5. Project Configuration
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-ink-muted">Project Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="LIVE">LIVE</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="IN DEVELOPMENT">IN DEVELOPMENT</option>
                  <option value="COMING SOON">COMING SOON</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as ProjectVisibility)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="public">Public (listed everywhere)</option>
                  <option value="unlisted">Unlisted (direct link only)</option>
                  <option value="private">Private (hidden)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted">Display Order</label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted">Completion Date</label>
                <input
                  type="date"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-3 rounded-xl border border-border bg-bg px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              <div>
                <p className="text-sm font-medium text-ink">Featured Project</p>
                <p className="text-xs text-ink-muted">
                  Highlight this project in the "Featured & Currently Working On" section.
                </p>
              </div>
            </label>
          </section>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated p-5">
            <button
              type="button"
              onClick={() => navigate("/admin/projects")}
              className="rounded-lg border border-border bg-bg px-4 py-2.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              Cancel
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs font-medium text-ink hover:border-border-strong"
              >
                <Eye className="h-4 w-4" />
                Preview Project
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmit(false)}
                className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-xs font-medium text-ink hover:bg-bg disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmit(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-xs font-medium text-bg hover:opacity-90 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {saving ? "Publishing..." : "Publish Project"}
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        multiple={pickerTarget === "screenshots"}
        onSelect={handlePickerSelect}
        onClose={() => setPickerTarget(null)}
      />

      <ProjectPreviewModal
        project={previewOpen ? previewSnapshot : null}
        onClose={() => setPreviewOpen(false)}
      />
    </AdminLayout>
  );
}
