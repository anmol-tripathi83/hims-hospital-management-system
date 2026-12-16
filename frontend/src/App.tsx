import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { ConsultationsPage } from './pages/ConsultationsPage';
import { AdmissionsPage } from './pages/AdmissionsPage';
import { BillingPage } from './pages/BillingPage';
import { DischargePage } from './pages/DischargePage';
import { StaffPage } from './pages/StaffPage';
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
            <Route path="admissions" element={<AdmissionsPage />} />
            <Route
              path="billing"
              element={
                <ProtectedRoute roles={['ADMIN', 'RECEPTION']}>
                  <BillingPage />
                </ProtectedRoute>
              }
            />
            <Route path="discharge" element={<DischargePage />} />
            <Route
              path="staff"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <StaffPage />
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