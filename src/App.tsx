import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ClinicProvider, useClinic } from './context/ClinicContext';
import { canAccessPath, ROLE_META } from './utils/permissions';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { AccessDeniedPage } from './pages/AccessDeniedPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ReceptionDashboard } from './pages/reception/ReceptionDashboard';
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { PharmacyDashboard } from './pages/pharmacy/PharmacyDashboard';
import { LabDashboard } from './pages/lab/LabDashboard';
import { EmergencyDashboard } from './pages/emergency/EmergencyDashboard';
import { PatientPortal } from './pages/patient/PatientPortal';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading } = useClinic();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-full border-4 border-teal-600 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading MediCare+ CMS...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessPath(currentUser.role, location.pathname)) {
    return (
      <DashboardLayout>
        <AccessDeniedPage />
      </DashboardLayout>
    );
  }

  return <DashboardLayout>{children}</DashboardLayout>;
};

const RootRedirect: React.FC = () => {
  const { currentUser, loading } = useClinic();
  if (loading) return null;
  if (!currentUser || !ROLE_META[currentUser.role]) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_META[currentUser.role].homePath} replace />;
};

export const App: React.FC = () => {
  return (
    <ClinicProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reception/*"
            element={
              <ProtectedRoute>
                <ReceptionDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/*"
            element={
              <ProtectedRoute>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pharmacy/*"
            element={
              <ProtectedRoute>
                <PharmacyDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lab/*"
            element={
              <ProtectedRoute>
                <LabDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/emergency/*"
            element={
              <ProtectedRoute>
                <EmergencyDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/*"
            element={
              <ProtectedRoute>
                <PatientPortal />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </ClinicProvider>
  );
};

export default App;
