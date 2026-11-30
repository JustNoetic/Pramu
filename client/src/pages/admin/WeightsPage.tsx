import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Career, CareerWeight, Competency, Subject, SubjectWeight } from '@pramu/shared';
import { useState } from 'react';
import { api } from '../../api/client';
import { useAdminList } from '../../api/hooks';
import { ErrorBox, Field, Loading, PageHeader } from '../../components/ui';

type Mode = 'subjects' | 'careers';
type Weight = { competencyId: number; weight: number; minLevel?: number };

export function WeightsPage() {
  const [mode, setMode] = useState<Mode>('subjects');
  const subjects = useAdminList<Subject>('subjects');
  const careers = useAdminList<Career>('careers');
  const competencies = useAdminList<Competency>('competencies');
  const [ownerId, setOwnerId] = useState<Record<Mode, string>>({ subjects: '', careers: '' });

  const owners = mode === 'subjects'
    ? (subjects.data ?? []).map((s) => ({ id: s.id, label: s.name }))
    : (careers.data ?? []).map((c) => ({ id: c.id, label: c.title }));
  const selected = ownerId[mode];

  return (
    <>
      <PageHeader title="Bobot">
        Mapel → kompetensi: seberapa besar nilai mapel membentuk kompetensi. Karier → kompetensi: seberapa penting kompetensi untuk jabatan,
        dan nilai minimumnya (0–1). Perubahan berlaku untuk perhitungan berikutnya; hasil lama tidak berubah.
      </PageHeader>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'subjects'} className={mode === 'subjects' ? 'active' : ''} onClick={() => setMode('subjects')}>Mapel → Kompetensi</button>
        <button role="tab" aria-selected={mode === 'careers'} className={mode === 'careers' ? 'active' : ''} onClick={() => setMode('careers')}>Karier → Kompetensi</button>
      </div>

      <div className="card stack">
        <Field label={mode === 'subjects' ? 'Mapel' : 'Karier'}>
          <select value={selected} onChange={(e) => setOwnerId({ ...ownerId, [mode]: e.target.value })}>
            <option value="" disabled>Pilih…</option>
            {owners.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </Field>
        {selected && competencies.data && (
          <WeightTable key={`${mode}-${selected}`} mode={mode} ownerId={Number(selected)} competencies={competencies.data} />
        )}
      </div>
    </>
  );
}

function WeightTable({ mode, ownerId, competencies }: { mode: Mode; ownerId: number; competencies: Competency[] }) {
  const qc = useQueryClient();
  const filter = mode === 'subjects' ? 'subjectId' : 'careerId';
  const queryPath = `weights/${mode}?${filter}=${ownerId}`;
  const list = useAdminList<SubjectWeight | CareerWeight>(queryPath);
  const name = new Map(competencies.map((k) => [k.id, k.name]));
  const [adding, setAdding] = useState('');

  const put = useMutation({
    mutationFn: ({ competencyId, ...body }: Weight) => api(`/admin/weights/${mode}/${ownerId}/${competencyId}`, { method: 'PUT', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', queryPath] }),
  });
  const del = useMutation({
    mutationFn: (competencyId: number) => api(`/admin/weights/${mode}/${ownerId}/${competencyId}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', queryPath] }),
  });

  if (list.isPending) return <Loading />;
  if (list.error) return <ErrorBox error={list.error} />;
  const used = new Set(list.data.map((w) => w.competencyId));
  const available = competencies.filter((k) => !used.has(k.id));

  return (
    <>
      <ErrorBox error={put.error ?? del.error} />
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Kompetensi</th>
              <th className="num">Bobot</th>
              {mode === 'careers' && <th className="num">Minimum</th>}
              <th className="actions" aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {list.data.map((w) => (
              <WeightRow key={w.competencyId} mode={mode} weight={w} name={name.get(w.competencyId) ?? `#${w.competencyId}`}
                busy={put.isPending || del.isPending} onSave={(v) => put.mutate(v)} onDelete={() => del.mutate(w.competencyId)} />
            ))}
            {!list.data.length && <tr><td colSpan={4} className="muted">Belum ada bobot.</td></tr>}
          </tbody>
        </table>
      </div>
      {available.length > 0 && (
        <div className="row">
          <select value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="Kompetensi baru">
            <option value="">Tambah kompetensi…</option>
            {available.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
          <button className="btn" disabled={!adding || put.isPending}
            onClick={() => put.mutate({ competencyId: Number(adding), weight: 0.5, ...(mode === 'careers' && { minLevel: 0 }) }, { onSuccess: () => setAdding('') })}>
            Tambah
          </button>
        </div>
      )}
    </>
  );
}

function WeightRow({ mode, weight, name, busy, onSave, onDelete }: {
  mode: Mode;
  weight: SubjectWeight | CareerWeight;
  name: string;
  busy: boolean;
  onSave: (w: Weight) => void;
  onDelete: () => void;
}) {
  const initialMin = 'minLevel' in weight ? String(weight.minLevel) : '0';
  const [w, setW] = useState(String(weight.weight));
  const [min, setMin] = useState(initialMin);
  const valid = (v: string) => v !== '' && Number(v) >= 0 && Number(v) <= 1;
  const dirty = w !== String(weight.weight) || min !== initialMin;

  return (
    <tr>
      <td>{name}</td>
      <td className="num"><input className={`input-small ${valid(w) ? '' : 'invalid'}`} inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} aria-label={`Bobot ${name}`} /></td>
      {mode === 'careers' && (
        <td className="num"><input className={`input-small ${valid(min) ? '' : 'invalid'}`} inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} aria-label={`Minimum ${name}`} /></td>
      )}
      <td className="actions">
        <button className="btn btn-small btn-primary" disabled={!dirty || !valid(w) || !valid(min) || busy}
          onClick={() => onSave({ competencyId: weight.competencyId, weight: Number(w), ...(mode === 'careers' && { minLevel: Number(min) }) })}>
          Simpan
        </button>
        <button className="btn btn-small btn-danger" disabled={busy} onClick={() => window.confirm(`Hapus bobot "${name}"?`) && onDelete()}>Hapus</button>
      </td>
    </tr>
  );
}
