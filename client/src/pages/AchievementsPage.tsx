import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Achievement, AchievementInput } from '@panca-talent/shared';
import { useState } from 'react';
import { api } from '../api/client';
import { useMyAchievements } from '../api/hooks';
import { AchievementForm, AchievementList } from '../components/achievements';
import { ErrorBox, Loading, PageHeader } from '../components/ui';

/** Student's achievements: submit for verification, fix rejected ones. */
export function AchievementsPage() {
  const list = useMyAchievements();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Achievement | 'new' | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['me', 'achievements'] });

  const save = useMutation({
    mutationFn: (body: AchievementInput) =>
      editing && editing !== 'new'
        ? api(`/me/achievements/${editing.id}`, { method: 'PUT', body })
        : api('/me/achievements', { method: 'POST', body }),
    onSuccess: () => {
      refresh();
      setEditing(null);
    },
  });
  const remove = useMutation({ mutationFn: (a: Achievement) => api(`/me/achievements/${a.id}`, { method: 'DELETE' }), onSuccess: refresh });
  const open = (next: Achievement | 'new') => {
    save.reset();
    setEditing(next);
  };

  return (
    <>
      <PageHeader title="Prestasi">
        Lomba, sertifikasi, atau penghargaan. Guru memverifikasi setiap prestasi; prestasi terverifikasi di bidang perhotelan menambah skor karier yang sesuai.
      </PageHeader>
      {editing ? (
        <AchievementForm initial={editing === 'new' ? undefined : editing}
          note="Setelah disimpan, prestasi menunggu verifikasi guru. Mengubah prestasi yang sudah diverifikasi akan mengirimnya ulang."
          pending={save.isPending} error={save.error} onSubmit={(b) => save.mutate(b)} onCancel={() => setEditing(null)} />
      ) : (
        <>
          <div className="row"><button className="btn btn-primary" onClick={() => open('new')}>+ Tambah prestasi</button></div>
          <ErrorBox error={remove.error} />
          {list.isPending ? <Loading /> : !list.data ? <ErrorBox error={list.error} /> : (
            <AchievementList achievements={list.data} onEdit={open} onDelete={(a) => remove.mutate(a)} busy={remove.isPending} />
          )}
        </>
      )}
    </>
  );
}
