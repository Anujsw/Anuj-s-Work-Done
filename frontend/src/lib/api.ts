
import type {
  AdminUser,
  Category,
  DashboardOverview,
  MediaAsset,
  Project,
  ProjectPayload,
  PublicBootstrap,
  WebsiteSettings,
  WorkStatistics,
} from "../types";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://anujs-work-api.onrender.com"
).replace(/\/+$/, "");

function buildApiUrl(path: string): string {
  return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const fullUrl = buildApiUrl(url);

  const res = await fetch(fullUrl, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;

    try {
      const data = await res.json();

      if (typeof data?.detail === "string") {
        detail = data.detail;
      } else if (Array.isArray(data?.detail)) {
        detail = data.detail
          .map((e: { msg?: string }) => e.msg || "Validation error")
          .join(", ");
      }
    } catch {
      // Ignore non-JSON error responses.
    }

    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Public
  getPublicBootstrap: () =>
    request<PublicBootstrap>("api/public/bootstrap"),

  getPublicProjects: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    return request<Project[]>(
      "api/public/projects" + (qs ? `?${qs}` : "")
    );
  },

  getPublicProjectBySlug: (slug: string) =>
    request<{ project: Project; related_projects: Project[] }>(
      `api/public/projects/${encodeURIComponent(slug)}`
    ),

  getPublicStats: () =>
    request<WorkStatistics>("api/public/stats"),

  getPublicSettings: () =>
    request<WebsiteSettings>("api/public/settings"),

  // Authentication
  login: (payload: {
    email: string;
    password: string;
    remember_me: boolean;
  }) =>
    request<AdminUser>("api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ message: string }>("api/auth/logout", {
      method: "POST",
    }),

  getMe: () =>
    request<AdminUser>("api/auth/me"),

  updateProfile: (payload: {
    name: string;
    email: string;
    role: string;
    bio: string;
  }) =>
    request<AdminUser>("api/auth/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: {
    current_password: string;
    new_password: string;
  }) =>
    request<{ message: string }>("api/auth/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string }>("api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (payload: {
    token: string;
    new_password: string;
  }) =>
    request<{ message: string }>("api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Admin Dashboard & Settings
  getDashboard: () =>
    request<DashboardOverview>("api/admin/dashboard"),

  getAdminSettings: () =>
    request<WebsiteSettings>("api/admin/settings"),

  updateAdminSettings: (payload: Partial<WebsiteSettings>) =>
    request<WebsiteSettings>("api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // Admin Categories
  getAdminCategories: () =>
    request<Category[]>("api/admin/categories"),

  createCategory: (payload: Partial<Category>) =>
    request<Category>("api/admin/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateCategory: (id: number, payload: Partial<Category>) =>
    request<Category>(`api/admin/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteCategory: (id: number) =>
    request<{ message: string }>(`api/admin/categories/${id}`, {
      method: "DELETE",
    }),

  // Admin Projects
  getAdminProjects: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    return request<Project[]>(
      "api/admin/projects" + (qs ? `?${qs}` : "")
    );
  },

  getAdminProject: (id: number) =>
    request<Project>(`api/admin/projects/${id}`),

  createProject: (payload: ProjectPayload) =>
    request<Project>("api/admin/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateProject: (id: number, payload: Partial<ProjectPayload>) =>
    request<Project>(`api/admin/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  duplicateProject: (id: number) =>
    request<Project>(`api/admin/projects/${id}/duplicate`, {
      method: "POST",
    }),

  publishProject: (id: number) =>
    request<Project>(`api/admin/projects/${id}/publish`, {
      method: "POST",
    }),

  unpublishProject: (id: number) =>
    request<Project>(`api/admin/projects/${id}/unpublish`, {
      method: "POST",
    }),

  archiveProject: (id: number) =>
    request<Project>(`api/admin/projects/${id}/archive`, {
      method: "POST",
    }),

  toggleFeatureProject: (id: number) =>
    request<Project>(`api/admin/projects/${id}/toggle-feature`, {
      method: "POST",
    }),

  reorderProjects: (
    items: Array<{ id: number; display_order: number }>
  ) =>
    request<{ message: string }>("api/admin/projects/reorder", {
      method: "POST",
      body: JSON.stringify({ items }),
    }),

  bulkProjectAction: (
    project_ids: number[],
    action:
      | "publish"
      | "unpublish"
      | "archive"
      | "feature"
      | "unfeature"
      | "delete"
  ) =>
    request<{ message: string }>("api/admin/projects/bulk", {
      method: "POST",
      body: JSON.stringify({ project_ids, action }),
    }),

  deleteProject: (id: number) =>
    request<{ message: string }>(`api/admin/projects/${id}`, {
      method: "DELETE",
    }),

  getTechSuggestions: () =>
    request<string[]>("api/admin/projects/technologies/suggestions"),

  // Admin Media
  getMediaAssets: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    return request<MediaAsset[]>(
      "api/admin/media" + (qs ? `?${qs}` : "")
    );
  },

  uploadMediaWithProgress: (
    files: File[],
    options: {
      kind?: "image" | "video" | "archive";
      projectId?: number | null;
      altText?: string;
      onProgress?: (pct: number) => void;
    } = {}
  ): Promise<MediaAsset[]> => {
    return new Promise((resolve, reject) => {
      const form = new FormData();

      files.forEach((file) => form.append("files", file));
      form.append("kind", options.kind || "image");

      if (options.projectId) {
        form.append("project_id", String(options.projectId));
      }

      if (options.altText) {
        form.append("alt_text", options.altText);
      }

      const xhr = new XMLHttpRequest();

      xhr.open("POST", buildApiUrl("api/admin/media/upload"));
      xhr.withCredentials = true;

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && options.onProgress) {
          options.onProgress(
            Math.round((evt.loaded / evt.total) * 100)
          );
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as MediaAsset[]);
          } catch {
            reject(
              new ApiError(xhr.status, "Invalid server response")
            );
          }
        } else {
          let detail = `Upload failed (${xhr.status})`;

          try {
            const parsed = JSON.parse(xhr.responseText);
            if (parsed?.detail) {
              detail = String(parsed.detail);
            }
          } catch {
            // Ignore non-JSON error responses.
          }

          reject(new ApiError(xhr.status, detail));
        }
      };

      xhr.onerror = () =>
        reject(new ApiError(0, "Network error during upload"));

      xhr.send(form);
    });
  },

  updateMediaAsset: (
    id: number,
    payload: { alt_text?: string; project_id?: number | null }
  ) =>
    request<MediaAsset>(`api/admin/media/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteMediaAsset: (id: number, force = false) =>
    request<{ message: string }>(
      `api/admin/media/${id}${force ? "?force=true" : ""}`,
      {
        method: "DELETE",
      }
    ),
};
