import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Role } from '@pramu/shared';
import { type ReactNode, useEffect } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { api } from '../api/client';
import { useMe } from '../api/hooks';
import { homeFor } from '../lib/labels';
import { Loading } from './ui';

const nav: Record<Role, [string, string][]> = {
  student: [['/profil', 'Profil'], ['/nilai', 'Nilai Rapor'], ['/hasil', 'Hasil']],
  admin: [['/admin/mapel', 'Mapel'], ['/admin/kompetensi', 'Kompetensi'], ['/admin/karier', 'Karier'], ['/admin/sekolah', 'Sekolah'], ['/admin/bobot', 'Bobot']],
};

export function Layout() {
  const { data: user } = useMe();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const logout = useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      qc.clear();
      qc.setQueryData(['me'], null);
      navigate('/masuk');
    },
  });

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="Pramu, beranda"><Brand /></Link>
          {user && (
            <nav className="nav">
              {nav[user.role].map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
            </nav>
          )}
          <div className="topbar-user">
            {user ? (
              <>
                <span className="muted email">{user.email}</span>
                <button className="btn btn-ghost" onClick={() => logout.mutate()} disabled={logout.isPending}>Keluar</button>
              </>
            ) : (
              <NavLink to="/masuk" className="btn btn-ghost">Masuk</NavLink>
            )}
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <span className="brand"><span className="brand-word">Pramu</span></span>
          <span>Pemetaan karier perhotelan untuk lulusan SMK Perhotelan</span>
        </div>
      </footer>
    </div>
  );
}

const Brand = () => (
  <>
    <span className="brand-mark" aria-hidden="true">P</span>
    <span className="brand-word">Pramu</span>
  </>
);

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { data: user, isPending } = useMe();
  const location = useLocation();
  if (isPending) return <Loading />;
  if (!user) return <Navigate to="/masuk" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}
