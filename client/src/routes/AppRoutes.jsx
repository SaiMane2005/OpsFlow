import { Navigate, Route, Routes } from 'react-router-dom'
import Workspace from '../layouts/Workspace'
import AuthPage from '../pages/AuthPage'
import CreateIncidentPage from '../pages/CreateIncidentPage'
import DashboardPage from '../pages/DashboardPage'
import ErrorPage from '../pages/ErrorPage'
import IncidentDetailsPage from '../pages/IncidentDetailsPage'
import IncidentListPage from '../pages/IncidentListPage'
import UserManagementPage from '../pages/UserManagementPage'
import { GuestRoute, ProtectedRoute } from './RouteGuards'

export default function AppRoutes() {
  return (
    <Routes>
      <Route index element={<Navigate replace to="/dashboard" />} />
      <Route element={<GuestRoute />}>
        <Route path="login" element={<AuthPage key="login" />} />
        <Route path="register" element={<AuthPage key="register" register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<Workspace />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="incidents" element={<IncidentListPage key="all" />} />
          <Route path="incidents/mine" element={<IncidentListPage key="mine" mine />} />
          <Route path="incidents/new" element={<CreateIncidentPage />} />
          <Route path="incidents/:id" element={<IncidentDetailsPage />} />
          <Route element={<ProtectedRoute role="ADMIN" />}>
            <Route path="users" element={<UserManagementPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="unauthorized" element={<ErrorPage unauthorized />} />
      <Route path="*" element={<ErrorPage />} />
    </Routes>
  )
}
