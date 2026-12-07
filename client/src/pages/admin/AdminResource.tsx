// Generic staff table + form, mirrors server/src/lib/crud.ts (and the account routes, which share its shape).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api/client';
import { useList } from '../../api/hooks';
import { ErrorBox, Field, Loading, Notice, PageHeader } from '../../components/ui';

export type FieldDef = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'password';
  options?: { value: string | number; label: string }[];
  /** Empty input is sent as null. */
  nullable?: boolean;
  hint?: string;
  /** Show in table (default true). */
  column?: boolean;
  /** Only in the create form (e.g. the initial password). */
  createOnly?: boolean;
};

type Row = { id: number } & Record<string, unknown>;
type Draft = Record<string, string>;
type Mode = { kind: 'new' } | { kind: 'edit'; row: Row } | { kind: 'reset'; row: Row } | null;

const toDraft = (fields: FieldDef[], row?: Row): Draft =>
  Object.fromEntries(fields.map((f) => [f.key, row?.[f.key] == null ? '' : String(row[f.key])]));

const fromDraft = (fields: FieldDef[], draft: Draft) =>
  Object.fromEntries(fields.map((f) => {
    const v = f.type === 'password' ? draft[f.key]! : draft[f.key]!.trim();
    if (v === '' && f.nullable) return [f.key, null];
    const numeric = f.type === 'number' || (f.type === 'select' && typeof f.options?.[0]?.value === 'number');
    return [f.key, numeric && v !== '' ? Number(v) : v];
  }));

export function AdminResource({ path, title, description, noun, fields, labelKey = 'name', catalogKey, resetPassword, searchable, rowLink }: {
  /** API base path, e.g. "/admin/subjects". */
  path: string;
  title: string;
  description?: string;
  /** Singular label, e.g. "mapel". */
  noun: string;
  fields: FieldDef[];
  /** Row field shown in confirmations. */
  labelKey?: string;
  /** Public catalog query key to refresh after changes (e.g. "subjects"). */
  catalogKey?: string;
  /** Adds a "Reset sandi" action (POST <path>/:id/reset-password). */
  resetPassword?: boolean;
  searchable?: boolean;
  /** Adds an "Buka" link per row (e.g. to a detail page). */
  rowLink?: (row: Row) => string;
}) {
  const qc = useQueryClient();
  const list = useList<Row>(path);
  const [mode, setMode] = useState<Mode>(null);
  const [draft, setDraft] = useState<Draft>(() => toDraft(fields));
  const [newPassword, setNewPassword] = useState('');
  const [query, setQuery] = useState('');
  const [done, setDone] = useState('');
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['list', path] });
    if (catalogKey) qc.invalidateQueries({ queryKey: [catalogKey], exact: true });
  };

  const formFields = fields.filter((f) => mode?.kind === 'new' || !f.createOnly);
  const save = useMutation({
    mutationFn: (body: unknown) =>
      mode?.kind === 'edit' ? api(`${path}/${mode.row.id}`, { method: 'PATCH', body }) : api(path, { method: 'POST', body }),
    onSuccess: () => {
      invalidate();
      setDone(mode?.kind === 'edit' ? `Perubahan ${noun} tersimpan.` : `${noun[0]!.toUpperCase()}${noun.slice(1)} ditambahkan.`);
      setMode(null);
    },
  });
  const reset = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) => api(`${path}/${id}/reset-password`, { method: 'POST', body: { password } }),
    onSuccess: () => {
      invalidate();
      setDone('Kata sandi direset. Pemilik akun wajib menggantinya saat login berikutnya.');
      setMode(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`${path}/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });

  const open = (next: Mode) => {
    save.reset();
    reset.reset();
    setDone('');
    setMode(next);
    setDraft(toDraft(fields, next?.kind === 'edit' ? next.row : undefined));
    setNewPassword('');
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(fromDraft(formFields, draft));
  };
  const display = (f: FieldDef, v: unknown) =>
    v == null || v === '' ? '—' : (f.options?.find((o) => String(o.value) === String(v))?.label ?? String(v));
  const columns = fields.filter((f) => f.column !== false && f.type !== 'password');
  const label = (row: Row) => String(row[labelKey] ?? row.id);

  const q = query.trim().toLowerCase();
  const rows = (list.data ?? []).filter((row) => !q || columns.some((f) => String(row[f.key] ?? '').toLowerCase().includes(q)));

  return (
    <>
      <PageHeader title={title}>{description}</PageHeader>

      {mode?.kind === 'reset' ? (
        <form className="card stack narrow" onSubmit={(e) => { e.preventDefault(); reset.mutate({ id: mode.row.id, password: newPassword }); }} noValidate>
          <h2>Reset kata sandi</h2>
          <p className="muted">Untuk {label(mode.row)}. Berikan kata sandi sementara ini kepada pemilik akun.</p>
          <Field label="Kata sandi sementara" hint="Minimal 8 karakter">
            <input type="text" autoComplete="off" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </Field>
          <ErrorBox error={reset.error} />
          <div className="row">
            <button className="btn btn-primary" disabled={reset.isPending}>Reset</button>
            <button type="button" className="btn btn-ghost" onClick={() => setMode(null)}>Batal</button>
          </div>
        </form>
      ) : mode ? (
        <form className="card stack" onSubmit={onSubmit} noValidate>
          <h2>{mode.kind === 'new' ? `Tambah ${noun}` : `Ubah ${noun}`}</h2>
          <div className="grid-2">
            {formFields.map((f) => (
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
                    type="text"
                    autoComplete="off"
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
            <button type="button" className="btn btn-ghost" onClick={() => setMode(null)}>Batal</button>
          </div>
        </form>
      ) : (
        <div className="row">
          <button className="btn btn-primary" onClick={() => open({ kind: 'new' })}>+ Tambah {noun}</button>
          {searchable && (
            <input className="search" type="search" placeholder={`Cari ${noun}…`} aria-label={`Cari ${noun}`}
              value={query} onChange={(e) => setQuery(e.target.value)} />
          )}
        </div>
      )}

      {done && !mode && <Notice>{done}</Notice>}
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
              {rows.map((row) => (
                <tr key={row.id}>
                  {columns.map((f) => <td key={f.key}>{display(f, row[f.key])}</td>)}
                  <td className="actions">
                    {rowLink && <Link className="btn btn-small btn-primary" to={rowLink(row)}>Buka</Link>}
                    <button className="btn btn-small" onClick={() => open({ kind: 'edit', row })}>Ubah</button>
                    {resetPassword && <button className="btn btn-small" onClick={() => open({ kind: 'reset', row })}>Reset sandi</button>}
                    <button
                      className="btn btn-small btn-danger"
                      disabled={remove.isPending}
                      onClick={() => window.confirm(`Hapus ${noun} "${label(row)}"?`) && remove.mutate(row.id)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={columns.length + 1} className="muted">{q ? 'Tidak ada yang cocok.' : `Belum ada ${noun}.`}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
