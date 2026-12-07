import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Layout, RequireRole } from './components/Layout';
import { AdminAbilities, AdminCareers, AdminSubjects } from './pages/admin/resources';
import { WeightsPage } from './pages/admin/WeightsPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { AssessmentPage } from './pages/AssessmentPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { GradesPage } from './pages/GradesPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResultDetailPage } from './pages/ResultDetailPage';
import { ResultsPage } from './pages/ResultsPage';
import { AdminTeachers, TeacherStudents } from './pages/staff/accounts';
import { ReviewsPage } from './pages/staff/ReviewsPage';
import { StudentDetailPage } from './pages/staff/StudentDetailPage';

const student = (el: ReactNode) => <RequireRole role="student">{el}</RequireRole>;
const staff = (el: ReactNode) => <RequireRole role={['teacher', 'admin']}>{el}</RequireRole>;
const admin = (el: ReactNode) => <RequireRole role="admin">{el}</RequireRole>;

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="masuk" element={<LoginPage />} />
        <Route path="ganti-sandi" element={<ChangePasswordPage />} />

        <Route path="profil" element={student(<ProfilePage />)} />
        <Route path="asesmen" element={student(<AssessmentPage />)} />
        <Route path="nilai" element={student(<GradesPage />)} />
        <Route path="prestasi" element={student(<AchievementsPage />)} />
        <Route path="hasil" element={student(<ResultsPage />)} />
        <Route path="hasil/:id" element={student(<ResultDetailPage />)} />

        <Route path="guru">
          <Route index element={<Navigate to="siswa" replace />} />
          <Route path="siswa" element={staff(<TeacherStudents />)} />
          <Route path="siswa/:id" element={staff(<StudentDetailPage />)} />
          <Route path="verifikasi" element={staff(<ReviewsPage />)} />
        </Route>

        <Route path="admin">
          <Route index element={<Navigate to="guru" replace />} />
          <Route path="guru" element={admin(<AdminTeachers />)} />
          <Route path="mapel" element={admin(<AdminSubjects />)} />
          <Route path="kemampuan" element={admin(<AdminAbilities />)} />
          <Route path="karier" element={admin(<AdminCareers />)} />
          <Route path="bobot" element={admin(<WeightsPage />)} />
        </Route>

        <Route path="*" element={<p>Halaman tidak ditemukan.</p>} />
      </Route>
    </Routes>
  );
}
