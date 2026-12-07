export type ProjectStatus =
  | "LIVE"
  | "COMPLETED"
  | "IN DEVELOPMENT"
  | "COMING SOON"
  | "ARCHIVED";

export type ProjectVisibility = "public" | "unlisted" | "private";
export type TechKind = "stack" | "framework" | "language" | "tool";
export type ThemeMode = "light" | "dark" | "system";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  bio: string;
  last_login_at: string | null;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  accent_color: string;
  display_order: number;
  project_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface TechnologyItem {
  id?: number;
  name: string;
  kind: TechKind;
  display_order: number;
}

export interface ProjectImage {
  id?: number;
  media_asset_id?: number | null;
  image_url: string;
  caption: string;
  display_order: number;
}

export interface Project {
  id: number;
  name: string;
  slug: string;
  short_description: string;
  full_description: string;
  category_id: number | null;
  category: {
    id: number;
    name: string;
    slug: string;
    icon: string;
    accent_color: string;
  } | null;

  live_url: string;
  github_url: string;
  demo_url: string;
  documentation_url: string;

  thumbnail_url: string;
  cover_image_url: string;
  video_url: string;
  source_zip_url: string;
  source_zip_name: string;
  source_zip_size: number;

  status: ProjectStatus;
  is_published: boolean;
  is_featured: boolean;
  visibility: ProjectVisibility;
  display_order: number;
  completion_date: string | null;
  features: string[];

  technologies: TechnologyItem[];
  images: ProjectImage[];

  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface ProjectPayload {
  name: string;
  slug?: string;
  short_description: string;
  full_description: string;
  category_id: number | null;
  live_url: string;
  github_url: string;
  demo_url: string;
  documentation_url: string;
  thumbnail_url: string;
  cover_image_url: string;
  video_url: string;
  source_zip_url: string;
  source_zip_name: string;
  source_zip_size: number;
  status: ProjectStatus;
  is_published: boolean;
  is_featured: boolean;
  visibility: ProjectVisibility;
  display_order: number;
  completion_date: string | null;
  features: string[];
  technologies: TechnologyItem[];
  images: ProjectImage[];
}

export interface MediaAsset {
  id: number;
  storage_key: string;
  url: string;
  filename: string;
  original_filename: string;
  mime_type: string;
  asset_type: "image" | "video" | "archive";
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  project_id: number | null;
  created_at: string;
}

export interface WebsiteSettings {
  website_name: string;
  website_description: string;
  hero_headline: string;
  hero_description: string;
  footer_tagline: string;
  logo_url: string;
  favicon_url: string;
  profile_image_url: string;
  about_image_url: string;
  owner_name: string;
  owner_title: string;
  owner_bio: string;
  email: string;
  phone: string;
  linkedin_url: string;
  github_url: string;
  location: string;
  availability_status: string;
  default_theme: ThemeMode;
  accent_color: string;
  allow_theme_toggle: boolean;
  seo_title: string;
  seo_description: string;
  og_image_url: string;
  updated_at: string;
}

export interface WorkStatistics {
  total_projects: number;
  live_websites: number;
  completed_projects: number;
  technologies_used: number;
  in_development_projects: number;
}

export interface PublicBootstrap {
  settings: WebsiteSettings;
  categories: Category[];
  stats: WorkStatistics;
  currently_working_on: Project[];
  projects: Project[];
}

export interface ActivityLog {
  id: number;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  entity_name: string;
  details: Record<string, unknown>;
  ip_address: string;
  created_at: string;
}

export interface DashboardOverview {
  total_projects: number;
  published_projects: number;
  live_websites: number;
  draft_projects: number;
  archived_projects: number;
  featured_projects: number;
  media_assets_count: number;
  categories_breakdown: Array<{
    id: number;
    name: string;
    slug: string;
    accent_color: string;
    count: number;
  }>;
  recently_added: Project[];
  recently_updated: Project[];
  recent_activity: ActivityLog[];
}

