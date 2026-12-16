import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { ConsultationsPage } from './pages/ConsultationsPage';
import type { UserRole } from './types/hims';

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: UserRole[] }> = ({
  children,
  roles,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        Loading HIMS session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const PlaceholderModule: React.FC<{ title: string; phase: string }> = ({ title, phase }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
    <h2 className="text-xl font-bold text-slate-900">{title}</h2>
    <p className="text-sm text-slate-500 mt-1">
      Authenticated session active. Full interactive UI for this module is coming in {phase}.
    </p>
  </div>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="patients" element={<PatientsPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route
              path="consultations"
              element={
                <ProtectedRoute roles={['ADMIN', 'DOCTOR']}>
                  <ConsultationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admissions"
              element={<PlaceholderModule title="IPD Admissions & Bed Allocation" phase="Phase 8" />}
            />
            <Route
              path="billing"
              element={
                <ProtectedRoute roles={['ADMIN', 'RECEPTION']}>
                  <PlaceholderModule title="Billing & Payments" phase="Phase 8" />
                </ProtectedRoute>
              }
            />
            <Route
              path="discharge"
              element={<PlaceholderModule title="Patient Discharge Desk" phase="Phase 8" />}
            />
            <Route
              path="staff"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <PlaceholderModule title="Doctors & Staff Management" phase="Phase 8" />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;