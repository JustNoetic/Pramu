// Generic admin table + form, mirrors server/src/lib/crud.ts.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { api } from '../../api/client';
import { useAdminList } from '../../api/hooks';
import { ErrorBox, Field, Loading, PageHeader } from '../../components/ui';

export type FieldDef = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea';
  options?: { value: string | number; label: string }[];
  /** Empty input is sent as null. */
  nullable?: boolean;
  hint?: string;
  /** Show in table (default true). */
  column?: boolean;
};

type Row = { id: number } & Record<string, unknown>;
type Draft = Record<string, string>;

const toDraft = (fields: FieldDef[], row?: Row): Draft =>
  Object.fromEntries(fields.map((f) => [f.key, row?.[f.key] == null ? '' : String(row[f.key])]));

const fromDraft = (fields: FieldDef[], draft: Draft) =>
  Object.fromEntries(fields.map((f) => {
    const v = draft[f.key]!.trim();
    if (v === '' && f.nullable) return [f.key, null];
    const numeric = f.type === 'number' || (f.type === 'select' && typeof f.options?.[0]?.value === 'number');
    return [f.key, numeric && v !== '' ? Number(v) : v];
  }));

export function AdminResource({ path, title, description, noun, fields }: {
  path: string;
  title: string;
  description?: string;
  /** Singular label, e.g. "mapel". */
  noun: string;
  fields: FieldDef[];
}) {
  const qc = useQueryClient();
  const list = useAdminList<Row>(path);
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(() => toDraft(fields));
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', path] });
    qc.invalidateQueries({ queryKey: [path], exact: true }); // public catalog cache (subjects, careers, schools)
  };

  const save = useMutation({
    mutationFn: (body: unknown) =>
      editing === 'new' ? api(`/admin/${path}`, { method: 'POST', body }) : api(`/admin/${path}/${(editing as Row).id}`, { method: 'PATCH', body }),
    onSuccess: () => {
      invalidate();
      setEditing(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`/admin/${path}/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });

  const open = (row: Row | 'new') => {
    save.reset();
    setEditing(row);
    setDraft(toDraft(fields, row === 'new' ? undefined : row));
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(fromDraft(fields, draft));
  };
  const display = (f: FieldDef, v: unknown) =>
    v == null || v === '' ? '—' : (f.options?.find((o) => String(o.value) === String(v))?.label ?? String(v));
  const columns = fields.filter((f) => f.column !== false);

  return (
    <>
      <PageHeader title={title}>{description}</PageHeader>

      {editing ? (
        <form className="card stack" onSubmit={onSubmit} noValidate>
          <h2>{editing === 'new' ? `Tambah ${noun}` : `Ubah ${noun}`}</h2>
          <div className="grid-2">
            {fields.map((f) => (
              <Field key={f.key} label={f.label} hint={f.hint}>
                {f.type === 'select' ? (
                  <select value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}>
                    {f.nullable ? <option value="">—</option> : <option value="" disabled>Pilih…</option>}
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea rows={3} value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
                ) : (
                  <input
                    inputMode={f.type === 'number' ? 'numeric' : undefined}
                    value={draft[f.key]}
                    onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                  />
                )}
              </Field>
            ))}
          </div>
          <ErrorBox error={save.error} />
          <div className="row">
            <button className="btn btn-primary" disabled={save.isPending}>Simpan</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Batal</button>
          </div>
        </form>
      ) : (
        <div className="row">
          <button className="btn btn-primary" onClick={() => open('new')}>+ Tambah {noun}</button>
        </div>
      )}

      <ErrorBox error={remove.error} />
      {list.isPending ? <Loading /> : list.error ? <ErrorBox error={list.error} /> : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                {columns.map((f) => <th key={f.key}>{f.label}</th>)}
                <th className="actions" aria-label="Aksi" />
              </tr>
            </thead>
            <tbody>
              {list.data.map((row) => (
                <tr key={row.id}>
                  {columns.map((f) => <td key={f.key}>{display(f, row[f.key])}</td>)}
                  <td className="actions">
                    <button className="btn btn-small" onClick={() => open(row)}>Ubah</button>
                    <button
                      className="btn btn-small btn-danger"
                      disabled={remove.isPending}
                      onClick={() => window.confirm(`Hapus ${noun} "${String(row.name ?? row.title ?? row.id)}"?`) && remove.mutate(row.id)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
