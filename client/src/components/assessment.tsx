// Shared assessment UI: profile summary (teacher + student), history list, and the teacher's one-form-per-student input.
import { type Assessment, type AssessmentInput, type AssessmentItem, type AssessmentKind, latestScores } from '@panca-talent/shared';
import { type FormEvent, Fragment, useState } from 'react';
import { formatDay, kindLabel, pancawaluya, scoreLabel, today } from '../lib/labels';
import { ErrorBox, Field, Meter } from './ui';

const groupsOf = (items: AssessmentItem[]) => {
  const groups = new Map<string, AssessmentItem[]>();
  for (const item of items) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  return [...groups];
};

const fmt = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Average of the latest score of each item in a group, or null when none is assessed. */
function groupAverage(items: AssessmentItem[], latest: ReturnType<typeof latestScores>) {
  const scores = items.flatMap((i) => (latest.has(i.id) ? [latest.get(i.id)!.score] : []));
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
}

/** Current profile: Pancawaluya as one bar per aspect, Kompetensi as the latest score per skill. */
export function AssessmentProfile({ kind, items, assessments }: { kind: AssessmentKind; items: AssessmentItem[]; assessments: Assessment[] }) {
  const ofKind = items.filter((i) => i.kind === kind);
  const latest = latestScores(assessments.filter((a) => a.kind === kind));

  if (kind === 'pancawaluya') {
    const byGroup = new Map(groupsOf(ofKind));
    return (
      <div className="profile-bars">
        {pancawaluya.map(([aspect, desc]) => {
          const avg = groupAverage(byGroup.get(aspect) ?? [], latest);
          return (
            <div key={aspect} className="profile-bar">
              <span className="profile-bar-label"><strong>{aspect}</strong><small className="muted">{desc}</small></span>
              <Meter value={avg === null ? null : avg / 4} />
              <span className="num">{avg === null ? '—' : `${fmt(avg)}/4`}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="profile-bars">
      {groupsOf(ofKind).map(([group, list]) => (
        <Fragment key={group}>
          <h3 className="profile-group">{group}</h3>
          {list.map((item) => {
            const s = latest.get(item.id);
            return (
              <div key={item.id} className="profile-bar">
                <span className="profile-bar-label">{item.name}</span>
                <Meter value={s ? s.score / 4 : null} />
                <span className="num" title={s ? `${scoreLabel[s.score]} · ${formatDay(s.date)}` : 'Belum dinilai'}>{s ? `${s.score}/4` : '—'}</span>
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}

/** History of assessment sessions, newest first. Actions only for staff. */
export function AssessmentHistory({ assessments, items, onEdit, onDelete, busy }: {
  assessments: Assessment[];
  items: AssessmentItem[];
  onEdit?: (a: Assessment) => void;
  onDelete?: (a: Assessment) => void;
  busy?: boolean;
}) {
  const itemById = new Map(items.map((i) => [i.id, i]));
  if (!assessments.length) return <p className="muted">Belum ada asesmen.</p>;
  return (
    <div className="stack">
      {assessments.map((a) => (
        <details key={a.id} className="card history">
          <summary>
            <span><strong>{formatDay(a.date)}</strong> <span className="muted small">· {a.scores.length} indikator · {a.teacherName ?? 'Guru'}</span></span>
            {(onEdit || onDelete) && (
              <span className="row">
                {onEdit && <button type="button" className="btn btn-small" onClick={(e) => { e.preventDefault(); onEdit(a); }}>Ubah</button>}
                {onDelete && (
                  <button type="button" className="btn btn-small btn-danger" disabled={busy}
                    onClick={(e) => { e.preventDefault(); if (window.confirm(`Hapus asesmen ${formatDay(a.date)}?`)) onDelete(a); }}>
                    Hapus
                  </button>
                )}
              </span>
            )}
          </summary>
          <table className="data compact">
            <tbody>
              {a.scores.map((s) => (
                <tr key={s.itemId}>
                  <td className="muted small">{itemById.get(s.itemId)?.group}</td>
                  <td>{itemById.get(s.itemId)?.name ?? `#${s.itemId}`}</td>
                  <td className="num"><span className={`score-chip score-${s.score}`}>{s.score}</span> <span className="small muted">{scoreLabel[s.score]}</span></td>
                  {a.kind === 'kompetensi' && <td>{s.evidenceUrl ? <a href={s.evidenceUrl} target="_blank" rel="noreferrer noopener">Bukti</a> : null}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          {a.note && <p className="small"><span className="muted">Catatan guru:</span> {a.note}</p>}
        </details>
      ))}
    </div>
  );
}

type Row = { score: number | null; evidenceUrl: string };

/** One form per student: a 1–4 picker for every item of the kind; rows left on "—" are not saved. */
export function AssessmentForm({ kind, items, initial, pending, error, onSubmit, onCancel }: {
  kind: AssessmentKind;
  items: AssessmentItem[];
  initial?: Assessment;
  pending: boolean;
  error: unknown;
  onSubmit: (input: AssessmentInput) => void;
  onCancel: () => void;
}) {
  const ofKind = items.filter((i) => i.kind === kind);
  const [date, setDate] = useState(initial?.date ?? today());
  const [note, setNote] = useState(initial?.note ?? '');
  const [rows, setRows] = useState<Record<number, Row>>(() =>
    Object.fromEntries(ofKind.map((i) => {
      const s = initial?.scores.find((x) => x.itemId === i.id);
      return [i.id, { score: s?.score ?? null, evidenceUrl: s?.evidenceUrl ?? '' }];
    })));
  const [localError, setLocalError] = useState<Error | null>(null);
  const set = (id: number, patch: Partial<Row>) => setRows({ ...rows, [id]: { ...rows[id]!, ...patch } });
  const filled = Object.values(rows).filter((r) => r.score !== null).length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const scores = ofKind.flatMap((i) => {
      const r = rows[i.id]!;
      return r.score === null ? [] : [{ itemId: i.id, score: r.score, evidenceUrl: r.evidenceUrl.trim() || null }];
    });
    if (!scores.length) return setLocalError(new Error('Isi skor minimal satu indikator'));
    setLocalError(null);
    onSubmit({ kind, date, note: note.trim() || null, scores });
  };

  return (
    <form className="card stack" onSubmit={submit} noValidate>
      <h2>{initial ? 'Ubah' : 'Tambah'} asesmen {kindLabel[kind]}</h2>
      <p className="muted small">
        Skala: {Object.entries(scoreLabel).map(([n, l]) => `${n} ${l.toLowerCase()}`).join(' · ')}. Biarkan “—” untuk indikator yang tidak dinilai.
      </p>
      <div className="grid-2">
        <Field label="Tanggal"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>

      {groupsOf(ofKind).map(([group, list]) => (
        <fieldset key={group} className="score-group">
          <legend>{group}</legend>
          {list.map((item) => {
            const r = rows[item.id]!;
            return (
              <div key={item.id} className="score-row">
                <span className="score-row-name">{item.name}</span>
                <div className="score-picker" role="radiogroup" aria-label={item.name}>
                  {[null, 1, 2, 3, 4].map((n) => (
                    <label key={n ?? 0} title={n ? scoreLabel[n] : 'Tidak dinilai'} className={r.score === n ? 'on' : ''}>
                      <input type="radio" name={`score-${item.id}`} aria-label={n ? `${n} ${scoreLabel[n]}` : 'Tidak dinilai'}
                        checked={r.score === n} onChange={() => set(item.id, { score: n })} />
                      {n ?? '—'}
                    </label>
                  ))}
                </div>
                {kind === 'kompetensi' && (
                  <input className="score-evidence" type="url" placeholder="Tautan bukti (foto/video), opsional" aria-label={`Bukti ${item.name}`}
                    value={r.evidenceUrl} onChange={(e) => set(item.id, { evidenceUrl: e.target.value })} disabled={r.score === null} />
                )}
              </div>
            );
          })}
        </fieldset>
      ))}

      <Field label="Catatan guru" hint="Tidak ditampilkan kepada siswa">
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <ErrorBox error={localError ?? error} />
      <div className="row">
        <button className="btn btn-primary" disabled={pending}>Simpan ({filled} dinilai)</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Batal</button>
      </div>
    </form>
  );
}
