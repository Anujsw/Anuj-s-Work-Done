import { useCallback, useEffect, useState } from "react";
import { Archive, Check, Copy, Film, Search, Trash2, Upload, X } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { formatBytes, formatDate } from "../../lib/utils";
import type { MediaAsset, Project } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { ConfirmDialog } from "../../components/ui/Primitives";
import { useToast } from "../../components/ui/Toast";

export function MediaLibraryPage() {
  const { showToast } = useToast();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [assetType, setAssetType] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ asset: MediaAsset; force: boolean } | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (assetType) params.asset_type = assetType;
      if (projectFilter) params.project_id = projectFilter;
      const [mediaList, projList] = await Promise.all([
        api.getMediaAssets(params),
        api.getAdminProjects(),
      ]);
      setAssets(mediaList);
      setProjects(projList);
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Failed to load media", "error");
    } finally {
      setLoading(false);
    }
  }, [search, assetType, projectFilter, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleUpload = async (files: File[], kind: "image" | "video" | "archive") => {
    if (!files.length) return;
    setUploadProgress(0);
    try {
      const uploaded = await api.uploadMediaWithProgress(files, {
        kind,
        projectId: projectFilter ? Number(projectFilter) : null,
        onProgress: setUploadProgress,
      });
      showToast(`Uploaded ${uploaded.length} file(s) to persistent storage`, "success");
      await load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Upload failed", "error");
    } finally {
      setUploadProgress(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { asset, force } = deleteTarget;
    try {
      await api.deleteMediaAsset(asset.id, force);
      setDeleteTarget(null);
      showToast("Media asset deleted", "success");
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && !force) {
        setDeleteTarget({ asset, force: true });
      } else {
        setDeleteTarget(null);
        showToast(err instanceof ApiError ? err.detail : "Failed to delete media", "error");
      }
    }
  };

  const copyUrl = async (asset: MediaAsset) => {
    await navigator.clipboard.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <AdminLayout
      title="Media Library"
      subtitle="Upload, organize, optimize, and reuse images, videos, and project archives"
      actions={
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg hover:opacity-90">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Images</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleUpload(Array.from(e.target.files || []), "image")}
            />
          </label>
        </div>
      }
    >
      {/* Dropzone & Progress */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const files = Array.from(e.dataTransfer.files || []);
          const imgs = files.filter((f) => f.type.startsWith("image/"));
          if (imgs.length) void handleUpload(imgs, "image");
        }}
        className="rounded-2xl border border-dashed border-border-strong bg-surface/50 p-6 text-center"
      >
        <p className="text-sm font-medium text-ink">
          Drag and drop images here, or use the upload buttons
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Images are automatically validated and optimized to WebP (max 10 MB). Videos max 100 MB. Source ZIP archives max 50 MB.
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          <label className="cursor-pointer rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
            Upload Images
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleUpload(Array.from(e.target.files || []), "image")}
            />
          </label>
          <label className="cursor-pointer rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
            Upload Video
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => handleUpload(Array.from(e.target.files || []), "video")}
            />
          </label>
          <label className="cursor-pointer rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
            Upload Source ZIP
            <input
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={(e) => handleUpload(Array.from(e.target.files || []), "archive")}
            />
          </label>
        </div>

        {uploadProgress !== null && (
          <div className="mx-auto mt-4 max-w-md">
            <div className="flex justify-between text-xs text-ink-muted mb-1">
              <span>Uploading...</span>
              <span className="font-mono">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div className="h-full bg-accent transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media by filename or alt text..."
            className="h-9 w-full rounded-lg border border-border bg-surface-elevated pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <select
          value={assetType}
          onChange={(e) => setAssetType(e.target.value)}
          className="h-9 rounded-lg border border-border bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
        >
          <option value="">All Asset Types</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
          <option value="archive">ZIP Archives</option>
        </select>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-9 rounded-lg border border-border bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">Loading media assets...</div>
      ) : assets.length === 0 ? (
        <div className="mt-8 rounded-xl border border-border bg-surface-elevated p-12 text-center text-sm text-ink-muted">
          No media assets found.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated"
            >
              <button
                type="button"
                onClick={() => setPreviewAsset(asset)}
                className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface text-left"
              >
                {asset.asset_type === "image" ? (
                  <img
                    src={asset.url}
                    alt={asset.alt_text || asset.original_filename}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : asset.asset_type === "video" ? (
                  <div className="flex h-full items-center justify-center gap-2 text-xs font-mono text-ink-muted">
                    <Film className="h-5 w-5 text-accent" />
                    <span>VIDEO</span>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center gap-2 text-xs font-mono text-ink-muted">
                    <Archive className="h-5 w-5 text-accent" />
                    <span>ZIP ARCHIVE</span>
                  </div>
                )}
              </button>

              <div className="flex flex-1 flex-col p-3.5">
                <p className="truncate text-xs font-semibold text-ink" title={asset.original_filename}>
                  {asset.original_filename}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                  {formatBytes(asset.size_bytes)}
                  {asset.width ? ` · ${asset.width}×${asset.height}` : ""}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                  <button
                    type="button"
                    onClick={() => copyUrl(asset)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    {copiedId === asset.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ asset, force: false })}
                    className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                    title="Delete asset"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <p className="truncate text-sm font-semibold text-ink">
                {previewAsset.original_filename}
              </p>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="rounded-lg p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {previewAsset.asset_type === "image" && (
                <img
                  src={previewAsset.url}
                  alt={previewAsset.original_filename}
                  className="max-h-[55vh] w-full rounded-lg border border-border bg-surface object-contain"
                />
              )}
              {previewAsset.asset_type === "video" && (
                <video src={previewAsset.url} controls className="max-h-[55vh] w-full rounded-lg" />
              )}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3 text-xs">
                <div>
                  <span className="text-ink-subtle">Type:</span>{" "}
                  <span className="font-mono text-ink">{previewAsset.mime_type}</span>
                </div>
                <div>
                  <span className="text-ink-subtle">Size:</span>{" "}
                  <span className="font-mono text-ink">{formatBytes(previewAsset.size_bytes)}</span>
                </div>
                <div>
                  <span className="text-ink-subtle">Uploaded:</span>{" "}
                  <span className="font-mono text-ink">{formatDate(previewAsset.created_at)}</span>
                </div>
                <div>
                  <span className="text-ink-subtle">Dimensions:</span>{" "}
                  <span className="font-mono text-ink">
                    {previewAsset.width ? `${previewAsset.width}×${previewAsset.height}` : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.force ? "Asset In Use — Force Delete?" : "Delete Media Asset"}
        description={
          deleteTarget?.force
            ? `"${deleteTarget.asset.original_filename}" is currently referenced by a project or setting. Deleting it permanently will break that image URL unless replaced.`
            : `Permanently delete "${deleteTarget?.asset.original_filename}" from storage?`
        }
        confirmLabel={deleteTarget?.force ? "Force Delete" : "Delete"}
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
