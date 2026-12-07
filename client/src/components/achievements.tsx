// Achievement (prestasi) list and form, used by students and teachers.
import { type Achievement, type AchievementInput, achievementSchema } from '@panca-talent/shared';
import { type FormEvent, type ReactNode, useState } from 'react';
import { achievementFieldLabel, achievementLevelLabel, formatDay, options } from '../lib/labels';
import { StatusBadge } from './review';
import { ErrorBox, Field } from './ui';

export function AchievementList({ achievements, onEdit, onDelete, busy, actions, empty = 'Belum ada prestasi.' }: {
  achievements: Achievement[];
  onEdit?: (a: Achievement) => void;
  onDelete?: (a: Achievement) => void;
  busy?: boolean;
  /** Extra controls per record, e.g. verify/reject for teachers. */
  actions?: (a: Achievement) => ReactNode;
  empty?: string;
}) {
  if (!achievements.length) return <p className="muted">{empty}</p>;
  return (
    <div className="stack">
      {achievements.map((a) => <AchievementCard key={a.id} a={a} onEdit={onEdit} onDelete={onDelete} busy={busy} actions={actions} />)}
    </div>
  );
}

export function AchievementCard({ a, onEdit, onDelete, busy, actions, children }: {
  a: Achievement;
  onEdit?: (a: Achievement) => void;
  onDelete?: (a: Achievement) => void;
  busy?: boolean;
  actions?: (a: Achievement) => ReactNode;
  children?: ReactNode;
}) {
  const facts = [achievementFieldLabel[a.field], achievementLevelLabel[a.level], a.result, a.date && formatDay(a.date)].filter(Boolean);
  return (
    <article className="card stack achievement">
      <header className="row achievement-head">
        <strong>{a.name}</strong>
        <StatusBadge status={a.status} />
      </header>
      {children}
      <p className="muted small">{facts.join(' · ')}</p>
      {a.evidenceUrl && <p className="small"><a href={a.evidenceUrl} target="_blank" rel="noreferrer noopener">Lihat bukti</a></p>}
      {a.status === 'rejected' && a.rejectReason && <p className="small reject-reason">Alasan ditolak: {a.rejectReason}</p>}
      {a.status !== 'pending' && a.reviewerName && (
        <p className="muted small">{a.status === 'verified' ? 'Diverifikasi' : 'Ditolak'} oleh {a.reviewerName}</p>
      )}
      {(onEdit || onDelete || actions) && (
        <div className="row">
          {actions?.(a)}
          {onEdit && <button className="btn btn-small" onClick={() => onEdit(a)}>Ubah</button>}
          {onDelete && (
            <button className="btn btn-small btn-danger" disabled={busy} onClick={() => window.confirm(`Hapus prestasi “${a.name}”?`) && onDelete(a)}>Hapus</button>
          )}
        </div>
      )}
    </article>
  );
}

export function AchievementForm({ initial, note, pending, error, onSubmit, onCancel }: {
  initial?: Achievement;
  note: string;
  pending: boolean;
  error: unknown;
  onSubmit: (input: AchievementInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    field: initial?.field ?? '',
    level: initial?.level ?? '',
    result: initial?.result ?? '',
    date: initial?.date ?? '',
    evidenceUrl: initial?.evidenceUrl ?? '',
  });
  const [localError, setLocalError] = useState<Error | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = achievementSchema.safeParse(form);
    if (!parsed.success) return setLocalError(new Error(parsed.error.issues.map((i) => i.message).join(' · ')));
    setLocalError(null);
    onSubmit(parsed.data);
  };

  return (
    <form className="card stack" onSubmit={submit} noValidate>
      <h2>{initial ? 'Ubah' : 'Tambah'} prestasi</h2>
      <p className="muted small">{note}</p>
      <Field label="Nama prestasi / lomba / sertifikasi"><input value={form.name} onChange={set('name')} /></Field>
      <div className="grid-2">
        <Field label="Bidang">
          <select value={form.field} onChange={set('field')}>
            <option value="" disabled>Pilih…</option>
            {options(achievementFieldLabel).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="Tingkat">
          <select value={form.level} onChange={set('level')}>
            <option value="" disabled>Pilih…</option>
            {options(achievementLevelLabel).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="Hasil" hint="Contoh: Juara 2, Finalis, Kompeten"><input value={form.result} onChange={set('result')} /></Field>
        <Field label="Tanggal"><input type="date" value={form.date} onChange={set('date')} /></Field>
      </div>
      <Field label="Tautan bukti" hint="Sertifikat atau foto (Google Drive, dll.)">
        <input type="url" placeholder="https://" value={form.evidenceUrl} onChange={set('evidenceUrl')} />
      </Field>
      <ErrorBox error={localError ?? error} />
      <div className="row">
        <button className="btn btn-primary" disabled={pending}>Simpan</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Batal</button>
      </div>
    </form>
  );
}
