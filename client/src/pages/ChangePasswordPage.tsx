import { useMutation, useQueryClient } from '@tanstack/react-query';
import { changePasswordSchema, type User } from '@panca-talent/shared';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { api } from '../api/client';
import { useMe } from '../api/hooks';
import { ErrorBox, Field, Loading, Notice, PageHeader } from '../components/ui';
import { homeFor } from '../lib/labels';

export function ChangePasswordPage() {
  const { data: me, isPending } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [localError, setLocalError] = useState<Error | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const save = useMutation({
    mutationFn: (body: unknown) => api<User>('/auth/password', { method: 'POST', body }),
    onSuccess: (user) => {
      const wasForced = me?.mustChangePassword;
      qc.setQueryData(['me'], user);
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      if (wasForced) navigate(homeFor(user), { replace: true });
    },
  });

  if (isPending) return <Loading />;
  if (!me) return <Navigate to="/masuk" replace />;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return setLocalError(new Error('Konfirmasi kata sandi tidak sama'));
    const parsed = changePasswordSchema.safeParse(form);
    if (!parsed.success) return setLocalError(new Error(parsed.error.issues.map((i) => i.message).join(' · ')));
    setLocalError(null);
    save.mutate(parsed.data);
  };

  return (
    <>
      <PageHeader title="Ganti kata sandi">
        {me.mustChangePassword
          ? 'Akunmu dibuat dengan kata sandi sementara. Buat kata sandi baru milikmu sendiri sebelum melanjutkan.'
          : 'Kata sandi baru berlaku untuk login berikutnya.'}
      </PageHeader>
      <form className="card stack narrow" onSubmit={onSubmit} noValidate>
        <Field label={me.mustChangePassword ? 'Kata sandi sementara' : 'Kata sandi lama'}>
          <input type="password" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} />
        </Field>
        <Field label="Kata sandi baru" hint="Minimal 8 karakter">
          <input type="password" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} />
        </Field>
        <Field label="Ulangi kata sandi baru">
          <input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
        </Field>
        <ErrorBox error={localError ?? save.error} />
        {save.isSuccess && <Notice>Kata sandi berhasil diganti.</Notice>}
        <div className="row">
          <button className="btn btn-primary" disabled={save.isPending}>Simpan kata sandi</button>
        </div>
      </form>
    </>
  );
}
