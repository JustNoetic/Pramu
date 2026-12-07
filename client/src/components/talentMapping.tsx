import { type TalentInterest, type TalentMapping, type TalentMappingInput, talentMappingSchema } from '@panca-talent/shared';
import { type FormEvent, useState } from 'react';
import { formatDay, interestLabel, options, today } from '../lib/labels';
import { ErrorBox, Field } from './ui';

export function TalentMappingList({ mappings, onEdit, onDelete, busy }: {
  mappings: TalentMapping[];
  onEdit?: (m: TalentMapping) => void;
  onDelete?: (m: TalentMapping) => void;
  busy?: boolean;
}) {
  if (!mappings.length) return <p className="muted">Belum ada pemetaan.</p>;
  return (
    <div className="stack">
      {mappings.map((m) => (
        <article key={m.id} className="card stack mapping">
          <header className="row mapping-head">
            <span className="chip">{interestLabel[m.interest]}</span>
            <span className="muted small">{formatDay(m.date)} · {m.teacherName ?? 'Guru'}</span>
            {(onEdit || onDelete) && (
              <span className="row mapping-actions">
                {onEdit && <button className="btn btn-small" onClick={() => onEdit(m)}>Ubah</button>}
                {onDelete && (
                  <button className="btn btn-small btn-danger" disabled={busy}
                    onClick={() => window.confirm(`Hapus pemetaan ${formatDay(m.date)}?`) && onDelete(m)}>Hapus</button>
                )}
              </span>
            )}
          </header>
          <p><span className="muted small">Potensi unggulan</span><br />{m.potential}</p>
          <p><span className="muted small">Rekomendasi pembinaan</span><br />{m.recommendation}</p>
          {m.note && <p className="small"><span className="muted">Catatan guru:</span> {m.note}</p>}
        </article>
      ))}
    </div>
  );
}

export function TalentMappingForm({ initial, pending, error, onSubmit, onCancel }: {
  initial?: TalentMapping;
  pending: boolean;
  error: unknown;
  onSubmit: (input: TalentMappingInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    date: initial?.date ?? today(),
    interest: initial?.interest ?? ('' as TalentInterest | ''),
    potential: initial?.potential ?? '',
    recommendation: initial?.recommendation ?? '',
    note: initial?.note ?? '',
  });
  const [localError, setLocalError] = useState<Error | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = talentMappingSchema.safeParse(form);
    if (!parsed.success) return setLocalError(new Error(parsed.error.issues.map((i) => i.message).join(' · ')));
    setLocalError(null);
    onSubmit(parsed.data);
  };

  return (
    <form className="card stack" onSubmit={submit} noValidate>
      <h2>{initial ? 'Ubah' : 'Tambah'} talent mapping</h2>
      <p className="muted small">Berdasarkan observasi, wawancara, dan portofolio. Ditampilkan kepada siswa (kecuali catatan guru); tidak memengaruhi skor karier.</p>
      <div className="grid-2">
        <Field label="Tanggal"><input type="date" value={form.date} onChange={set('date')} /></Field>
        <Field label="Minat utama">
          <select value={form.interest} onChange={set('interest')}>
            <option value="" disabled>Pilih…</option>
            {options(interestLabel).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Potensi unggulan"><input value={form.potential} onChange={set('potential')} /></Field>
      <Field label="Rekomendasi pembinaan"><textarea rows={3} value={form.recommendation} onChange={set('recommendation')} /></Field>
      <Field label="Catatan guru" hint="Tidak ditampilkan kepada siswa"><textarea rows={2} value={form.note} onChange={set('note')} /></Field>
      <ErrorBox error={localError ?? error} />
      <div className="row">
        <button className="btn btn-primary" disabled={pending}>Simpan</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Batal</button>
      </div>
    </form>
  );
}
