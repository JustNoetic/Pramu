import { useMutation, useQueryClient } from '@tanstack/react-query';
import { credentialsSchema, type User } from '@pramu/shared';
import { type FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { api } from '../api/client';
import { useMe } from '../api/hooks';
import { ErrorBox, Field } from '../components/ui';
import { homeFor } from '../lib/labels';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<Error | null>(null);

  const submit = useMutation({
    mutationFn: (body: unknown) => api<User>(isLogin ? '/auth/login' : '/auth/register', { method: 'POST', body }),
    onSuccess: (user) => {
      qc.setQueryData(['me'], user);
      navigate(isLogin ? (from ?? homeFor(user)) : '/profil', { replace: true });
    },
  });

  // Already logged in (but not via this form, which navigates itself in onSuccess).
  if (me && submit.isIdle) return <Navigate to={homeFor(me)} replace />;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = credentialsSchema.safeParse({ email, password });
    if (!parsed.success) return setLocalError(new Error(parsed.error.issues.map((i) => i.message).join(' · ')));
    setLocalError(null);
    submit.mutate(parsed.data);
  };

  return (
    <div className="auth">
      <div className="card auth-split">
        <div className="auth-visual">
          <p className="eyebrow">Karier perhotelan</p>
          <blockquote>Setiap karier hebat di hotel dimulai dari langkah pertama.</blockquote>
        </div>
        <div className="auth-form">
          <h1>{isLogin ? 'Masuk' : 'Daftar akun'}</h1>
          <p className="muted">
            {isLogin ? 'Lanjutkan ke rekomendasi kariermu.' : 'Temukan karier perhotelan yang cocok dengan nilai rapormu.'}
          </p>
          <form onSubmit={onSubmit} className="stack" noValidate>
            <Field label="Email">
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Kata sandi" hint={isLogin ? undefined : 'Minimal 8 karakter'}>
              <input type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            <ErrorBox error={localError ?? submit.error} />
            <button className="btn btn-primary" disabled={submit.isPending}>{isLogin ? 'Masuk' : 'Daftar'}</button>
          </form>
          <p className="muted small">
            {isLogin ? <>Belum punya akun? <Link to="/daftar">Daftar</Link></> : <>Sudah punya akun? <Link to="/masuk">Masuk</Link></>}
          </p>
        </div>
      </div>
    </div>
  );
}
