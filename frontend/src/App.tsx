import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "./lib/theme";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./components/ui/Toast";

import { HomePage } from "./pages/public/HomePage";
import { ProjectDetailPage } from "./pages/public/ProjectDetailPage";

import { LoginPage } from "./pages/admin/LoginPage";
import { ForgotPasswordPage } from "./pages/admin/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/admin/ResetPasswordPage";
import { DashboardPage } from "./pages/admin/DashboardPage";
import { ProjectsListPage } from "./pages/admin/ProjectsListPage";
import { ProjectEditorPage } from "./pages/admin/ProjectEditorPage";
import { CategoriesPage } from "./pages/admin/CategoriesPage";
import { MediaLibraryPage } from "./pages/admin/MediaLibraryPage";
import {
  ContactSettingsPage,
  ProfileSettingsPage,
  ThemeSettingsPage,
  WebsiteSettingsPage,
} from "./pages/admin/SettingsPages";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<ProjectDetailPage />} />

          {/* Admin Auth Routes */}
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/admin/reset-password" element={<ResetPasswordPage />} />

          {/* Protected Admin CMS Routes */}
          <Route path="/admin/dashboard" element={<DashboardPage />} />
          <Route path="/admin/projects" element={<ProjectsListPage mode="all" />} />
          <Route path="/admin/projects/new" element={<ProjectEditorPage />} />
          <Route path="/admin/projects/:id/edit" element={<ProjectEditorPage />} />
          <Route path="/admin/drafts" element={<ProjectsListPage mode="draft" />} />
          <Route path="/admin/published" element={<ProjectsListPage mode="published" />} />
          <Route path="/admin/categories" element={<CategoriesPage />} />
          <Route path="/admin/media" element={<MediaLibraryPage />} />
          <Route path="/admin/settings" element={<WebsiteSettingsPage />} />
          <Route path="/admin/theme" element={<ThemeSettingsPage />} />
          <Route path="/admin/contact" element={<ContactSettingsPage />} />
          <Route path="/admin/profile" element={<ProfileSettingsPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <AnimatedRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}