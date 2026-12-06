import React, { useEffect, useState } from "react";
import { Check, Search, Upload, X } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { formatBytes } from "../../lib/utils";
import type { MediaAsset } from "../../types";
import { useToast } from "../ui/Toast";

export function MediaPickerModal({
  open,
  multiple = false,
  onSelect,
  onClose,
}: {
  open: boolean;
  multiple?: boolean;
  onSelect: (assets: MediaAsset[]) => void;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const list = await api.getMediaAssets({ asset_type: "image" });
      setAssets(list);
    } catch {
      showToast("Failed to load media library", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setSelectedIds([]);
      void loadAssets();
    }
  }, [open]);

  if (!open) return null;

  const filtered = assets.filter((a) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      a.original_filename.toLowerCase().includes(q) ||
      a.alt_text.toLowerCase().includes(q)
    );
  });

  const toggleSelect = (asset: MediaAsset) => {
    if (!multiple) {
      onSelect([asset]);
      onClose();
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(asset.id) ? prev.filter((id) => id !== asset.id) : [...prev, asset.id]
    );
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setProgress(0);
    try {
      const uploaded = await api.uploadMediaWithProgress(files, {
        kind: "image",
        onProgress: setProgress,
      });
      setAssets((prev) => [...uploaded, ...prev]);
      showToast(`Uploaded ${uploaded.length} image(s)`, "success");
      if (!multiple && uploaded[0]) {
        onSelect([uploaded[0]]);
        onClose();
      } else {
        setSelectedIds((prev) => [...prev, ...uploaded.map((u) => u.id)]);
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : "Upload failed", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">
              Select or Upload Media
            </h3>
            <p className="text-xs text-ink-muted">
              Reuse existing optimized assets or upload new images
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-6 py-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename or alt text..."
              className="h-9 w-full rounded-lg border border-border bg-bg pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg hover:opacity-90">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? `Uploading ${progress}%` : "Upload Images"}</span>
            <input
              type="file"
              accept="image/*"
              multiple={multiple}
              disabled={uploading}
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <p className="text-center text-sm text-ink-muted py-12">Loading media library...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-sm text-ink-muted py-12">
              No images found. Upload one above to get started.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((asset) => {
                const selected = selectedIds.includes(asset.id);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggleSelect(asset)}
                    className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
                      selected
                        ? "border-accent ring-2 ring-accent/40"
                        : "border-border hover:border-border-strong"
                    }`}
                  >
                    <div className="aspect-[16/10] bg-surface">
                      <img
                        src={asset.url}
                        alt={asset.alt_text || asset.original_filename}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    {selected && (
                      <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shadow">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                    <div className="p-2.5 bg-surface-elevated">
                      <p className="truncate text-xs font-medium text-ink">
                        {asset.original_filename}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-ink-subtle">
                        {formatBytes(asset.size_bytes)}
                        {asset.width ? ` · ${asset.width}×${asset.height}` : ""}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {multiple && (
          <div className="flex items-center justify-between border-t border-border bg-surface px-6 py-3">
            <span className="text-xs text-ink-muted">{selectedIds.length} selected</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-border bg-surface-elevated px-4 py-2 text-xs font-medium text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  onSelect(assets.filter((a) => selectedIds.includes(a.id)));
                  onClose();
                }}
                className="rounded-lg bg-ink px-4 py-2 text-xs font-medium text-bg disabled:opacity-50"
              >
                Use Selected ({selectedIds.length})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

