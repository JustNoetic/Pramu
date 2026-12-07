import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Role } from '@panca-talent/shared';
import { type ReactNode, useEffect } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { api } from '../api/client';
import { useMe } from '../api/hooks';
import { homeFor, roleLabel } from '../lib/labels';
import { Loading } from './ui';

const nav: Record<Role, [string, string][]> = {
  student: [['/profil', 'Profil'], ['/asesmen', 'Asesmen'], ['/nilai', 'Nilai Rapor'], ['/prestasi', 'Prestasi'], ['/hasil', 'Hasil']],
  teacher: [['/guru/siswa', 'Siswa'], ['/guru/verifikasi', 'Verifikasi']],
  admin: [
    ['/admin/guru', 'Guru'], ['/guru/siswa', 'Siswa'], ['/guru/verifikasi', 'Verifikasi'], ['/admin/mapel', 'Mapel'], ['/admin/kemampuan', 'Kemampuan'],
    ['/admin/karier', 'Karier'], ['/admin/bobot', 'Bobot'],
  ],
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
          <Link to="/" className="brand" aria-label="PANCA TALENT, beranda"><Brand /></Link>
          {user && !user.mustChangePassword && (
            <nav className="nav">
              {nav[user.role].map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
            </nav>
          )}
          <div className="topbar-user">
            {user ? (
              <>
                <NavLink to="/ganti-sandi" className="muted email" title="Ganti kata sandi">{user.name} · {roleLabel[user.role]}</NavLink>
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
          <span className="brand"><span className="brand-word">Panca Talent</span></span>
          <span>Asesmen &amp; pengembangan talenta siswa Perhotelan · SMK Negeri 1 Cisarua</span>
        </div>
      </footer>
    </div>
  );
}

const Brand = () => (
  <>
    <span className="brand-mark" aria-hidden="true">P</span>
    <span className="brand-word">Panca Talent</span>
  </>
);

export function RequireRole({ role, children }: { role: Role | Role[]; children: ReactNode }) {
  const { data: user, isPending } = useMe();
  const location = useLocation();
  if (isPending) return <Loading />;
  if (!user) return <Navigate to="/masuk" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword) return <Navigate to="/ganti-sandi" replace />;
  if (!([] as Role[]).concat(role).includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return children;
}
