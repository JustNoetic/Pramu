import { useMutation, useQueryClient } from '@tanstack/react-query';
import { loginSchema, type User } from '@panca-talent/shared';
import { type FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { api } from '../api/client';
import { useMe } from '../api/hooks';
import { ErrorBox, Field } from '../components/ui';
import { homeFor } from '../lib/labels';

export function LoginPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<Error | null>(null);

  const submit = useMutation({
    mutationFn: (body: unknown) => api<User>('/auth/login', { method: 'POST', body }),
    onSuccess: (user) => {
      qc.setQueryData(['me'], user);
      navigate(user.mustChangePassword ? '/ganti-sandi' : (from ?? homeFor(user)), { replace: true });
    },
  });

  // Already logged in (but not via this form, which navigates itself in onSuccess).
  if (me && submit.isIdle) return <Navigate to={homeFor(me)} replace />;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ login, password });
    if (!parsed.success) return setLocalError(new Error(parsed.error.issues.map((i) => i.message).join(' · ')));
    setLocalError(null);
    submit.mutate(parsed.data);
  };

  return (
    <div className="auth">
      <div className="card auth-split">
        <div className="auth-visual">
          <p className="eyebrow">SMK Negeri 1 Cisarua</p>
          <blockquote>Cageur, bageur, bener, pinter, singer.</blockquote>
        </div>
        <div className="auth-form">
          <h1>Masuk</h1>
          <p className="muted">Siswa masuk dengan NIS. Guru dan admin masuk dengan email.</p>
          <form onSubmit={onSubmit} className="stack" noValidate>
            <Field label="Email atau NIS">
              <input autoComplete="username" autoCapitalize="none" value={login} onChange={(e) => setLogin(e.target.value)} required />
            </Field>
            <Field label="Kata sandi">
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            <ErrorBox error={localError ?? submit.error} />
            <button className="btn btn-primary" disabled={submit.isPending}>Masuk</button>
          </form>
          <p className="muted small">Belum punya akun? Siswa didaftarkan oleh guru, guru didaftarkan oleh admin.</p>
        </div>
      </div>
    </div>
  );
}
