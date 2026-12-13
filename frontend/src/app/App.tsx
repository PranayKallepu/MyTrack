import { lazy } from 'react'
import { Link, Route, Routes } from 'react-router'
import LoginPage from '../features/auth/LoginPage'
import AppLayout from './AppLayout'
import RequireAuth from './RequireAuth'

// Pages load on first visit, so the login screen does not wait for the whole app.
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'))
const WorkspacePage = lazy(() => import('../features/workspace/WorkspacePage'))
const ProjectSettingsPage = lazy(() => import('../features/projects/ProjectSettingsPage'))
const ArchivedPage = lazy(() => import('../features/projects/ArchivedPage'))
const CategoryPage = lazy(() => import('../features/categories/CategoryPage'))

/** Routes for screens S1–S7 (document 2). The Task panel (S4) is `?task=` on the workspace. */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="projects/:projectId" element={<WorkspacePage />} />
        <Route path="projects/:projectId/settings" element={<ProjectSettingsPage />} />
        <Route path="categories/:categoryId" element={<CategoryPage />} />
        <Route path="archived" element={<ArchivedPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function NotFound() {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
      <p>This page does not exist.</p>
      <Link to="/" className="mt-2 inline-block text-sm text-primary-600 hover:underline">
        Back to Dashboard
      </Link>
    </div>
  )
}
