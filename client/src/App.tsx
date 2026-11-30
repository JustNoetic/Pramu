import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Layout, RequireRole } from './components/Layout';
import { AdminCareers, AdminCompetencies, AdminSchools, AdminSubjects } from './pages/admin/resources';
import { WeightsPage } from './pages/admin/WeightsPage';
import { AuthPage } from './pages/AuthPage';
import { GradesPage } from './pages/GradesPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { ResultDetailPage } from './pages/ResultDetailPage';
import { ResultsPage } from './pages/ResultsPage';

const student = (el: ReactNode) => <RequireRole role="student">{el}</RequireRole>;
const admin = (el: ReactNode) => <RequireRole role="admin">{el}</RequireRole>;

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="masuk" element={<AuthPage mode="login" />} />
        <Route path="daftar" element={<AuthPage mode="register" />} />

        <Route path="profil" element={student(<ProfilePage />)} />
        <Route path="nilai" element={student(<GradesPage />)} />
        <Route path="hasil" element={student(<ResultsPage />)} />
        <Route path="hasil/:id" element={student(<ResultDetailPage />)} />

        <Route path="admin">
          <Route index element={<Navigate to="mapel" replace />} />
          <Route path="mapel" element={admin(<AdminSubjects />)} />
          <Route path="kompetensi" element={admin(<AdminCompetencies />)} />
          <Route path="karier" element={admin(<AdminCareers />)} />
          <Route path="sekolah" element={admin(<AdminSchools />)} />
          <Route path="bobot" element={admin(<WeightsPage />)} />
        </Route>

        <Route path="*" element={<p>Halaman tidak ditemukan.</p>} />
      </Route>
    </Routes>
  );
}
