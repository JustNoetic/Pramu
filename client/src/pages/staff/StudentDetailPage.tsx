import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  Achievement, AchievementInput, Assessment, AssessmentInput, AssessmentItem, AssessmentKind, TalentMapping, TalentMappingInput,
} from '@panca-talent/shared';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { api } from '../../api/client';
import {
  useAssessmentItems, useStudent, useStudentAchievements, useStudentAssessments, useStudentGrades, useStudentMappings, useStudentSemesters, useSubjects,
} from '../../api/hooks';
import { AchievementForm, AchievementList } from '../../components/achievements';
import { ReviewActions } from '../../components/review';
import { AssessmentForm, AssessmentHistory, AssessmentProfile } from '../../components/assessment';
import { TalentMappingForm, TalentMappingList } from '../../components/talentMapping';
import { ErrorBox, Loading, PageHeader } from '../../components/ui';
import { genderLabel, interestLabel } from '../../lib/labels';
import { GradesForm } from '../GradesPage';

const tabs = [
  ['ringkasan', 'Ringkasan'], ['pancawaluya', 'Pancawaluya'], ['kompetensi', 'Kompetensi'], ['nilai', 'Nilai Rapor'], ['prestasi', 'Prestasi'],
  ['mapping', 'Talent Mapping'],
] as const;
type Tab = (typeof tabs)[number][0];

export function StudentDetailPage() {
  const id = Number(useParams().id);
  const [params, setParams] = useSearchParams();
  const tab = (tabs.find(([t]) => t === params.get('tab'))?.[0] ?? 'ringkasan') as Tab;
  const student = useStudent(id);
  const items = useAssessmentItems();
  const assessments = useStudentAssessments(id);
  const mappings = useStudentMappings(id);

  if (student.isPending) return <Loading />;
  if (student.error) return <ErrorBox error={student.error} />;
  const s = student.data;
  const facts = [s.nis, s.className ?? 'Kelas belum diisi', s.gender && genderLabel[s.gender], s.graduationYear && `Lulus ${s.graduationYear}`].filter(Boolean);

  return (
    <>
      <p className="small"><Link to="/guru/siswa">← Data siswa</Link></p>
      <PageHeader title={s.name}>{facts.join(' · ')}</PageHeader>

      <div className="tabs" role="tablist">
        {tabs.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setParams({ tab: t }, { replace: true })}>{label}</button>
        ))}
      </div>

      {tab === 'nilai' ? <GradesTab studentId={id} /> : tab === 'prestasi' ? <AchievementsTab studentId={id} /> :
        items.isPending || assessments.isPending || mappings.isPending ? <Loading /> : items.error || assessments.error || mappings.error ? (
        <ErrorBox error={items.error ?? assessments.error ?? mappings.error} />
      ) : tab === 'ringkasan' ? (
        <Summary studentId={id} items={items.data} assessments={assessments.data} mappings={mappings.data} onOpen={(t) => setParams({ tab: t }, { replace: true })} />
      ) : tab === 'mapping' ? (
        <MappingTab studentId={id} mappings={mappings.data} />
      ) : (
        <AssessmentTab key={tab} studentId={id} kind={tab} items={items.data} assessments={assessments.data.filter((a) => a.kind === tab)} />
      )}
    </>
  );
}

function Summary({ studentId, items, assessments, mappings, onOpen }: {
  studentId: number;
  items: AssessmentItem[];
  assessments: Assessment[];
  mappings: TalentMapping[];
  onOpen: (tab: Tab) => void;
}) {
  const count = (kind: AssessmentKind) => assessments.filter((a) => a.kind === kind).length;
  const latest = mappings[0];
  const semesters = useStudentSemesters(studentId).data ?? [];
  const achievements = useStudentAchievements(studentId).data ?? [];
  const pendingSemesters = semesters.filter((s) => s.status === 'pending').map((s) => s.semester);
  const pendingAchievements = achievements.filter((a) => a.status === 'pending').length;
  return (
    <div className="grid-2 summary">
      <section className="card stack">
        <header className="row"><h2>Pancawaluya</h2><span className="muted small">{count('pancawaluya')} asesmen</span></header>
        <AssessmentProfile kind="pancawaluya" items={items} assessments={assessments} />
        <button className="btn btn-small" onClick={() => onOpen('pancawaluya')}>Kelola asesmen →</button>
      </section>
      <section className="card stack">
        <header className="row"><h2>Kompetensi</h2><span className="muted small">{count('kompetensi')} asesmen</span></header>
        <AssessmentProfile kind="kompetensi" items={items} assessments={assessments} />
        <button className="btn btn-small" onClick={() => onOpen('kompetensi')}>Kelola asesmen →</button>
      </section>
      <section className="card stack">
        <h2>Talent mapping terbaru</h2>
        {latest ? (
          <>
            <p><span className="chip">{interestLabel[latest.interest]}</span> {latest.potential}</p>
            <p>{latest.recommendation}</p>
          </>
        ) : <p className="muted">Belum ada pemetaan.</p>}
        <button className="btn btn-small" onClick={() => onOpen('mapping')}>Kelola pemetaan →</button>
      </section>
      <section className="card stack">
        <h2>Nilai &amp; prestasi</h2>
        <p>
          {semesters.filter((s) => s.status === 'verified').length} semester terverifikasi
          {pendingSemesters.length > 0 && <> · <strong>menunggu: semester {pendingSemesters.join(', ')}</strong></>}
        </p>
        <p>
          {achievements.filter((a) => a.status === 'verified').length} prestasi terverifikasi
          {pendingAchievements > 0 && <> · <strong>{pendingAchievements} menunggu</strong></>}
        </p>
        <span className="row">
          <button className="btn btn-small" onClick={() => onOpen('nilai')}>Nilai rapor →</button>
          <button className="btn btn-small" onClick={() => onOpen('prestasi')}>Prestasi →</button>
        </span>
      </section>
    </div>
  );
}

function AssessmentTab({ studentId, kind, items, assessments }: { studentId: number; kind: AssessmentKind; items: AssessmentItem[]; assessments: Assessment[] }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Assessment | 'new' | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['student', studentId] });

  const save = useMutation({
    mutationFn: (body: AssessmentInput) =>
      editing && editing !== 'new'
        ? api(`/teacher/assessments/${editing.id}`, { method: 'PUT', body })
        : api(`/teacher/students/${studentId}/assessments`, { method: 'POST', body }),
    onSuccess: () => {
      refresh();
      setEditing(null);
    },
  });
  const remove = useMutation({ mutationFn: (a: Assessment) => api(`/teacher/assessments/${a.id}`, { method: 'DELETE' }), onSuccess: refresh });
  const open = (next: Assessment | 'new') => {
    save.reset();
    setEditing(next);
  };

  if (editing) {
    return <AssessmentForm kind={kind} items={items} initial={editing === 'new' ? undefined : editing}
      pending={save.isPending} error={save.error} onSubmit={(b) => save.mutate(b)} onCancel={() => setEditing(null)} />;
  }
  return (
    <>
      <div className="row"><button className="btn btn-primary" onClick={() => open('new')}>+ Tambah asesmen</button></div>
      <section className="card stack">
        <h2>Profil terkini</h2>
        <p className="muted small">Skor terbaru tiap indikator.</p>
        <AssessmentProfile kind={kind} items={items} assessments={assessments} />
      </section>
      <h2 className="section-title">Riwayat</h2>
      <ErrorBox error={remove.error} />
      <AssessmentHistory assessments={assessments} items={items} onEdit={open} onDelete={(a) => remove.mutate(a)} busy={remove.isPending} />
    </>
  );
}

function MappingTab({ studentId, mappings }: { studentId: number; mappings: TalentMapping[] }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<TalentMapping | 'new' | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['student', studentId] });

  const save = useMutation({
    mutationFn: (body: TalentMappingInput) =>
      editing && editing !== 'new'
        ? api(`/teacher/talent-mappings/${editing.id}`, { method: 'PUT', body })
        : api(`/teacher/students/${studentId}/talent-mappings`, { method: 'POST', body }),
    onSuccess: () => {
      refresh();
      setEditing(null);
    },
  });
  const remove = useMutation({ mutationFn: (m: TalentMapping) => api(`/teacher/talent-mappings/${m.id}`, { method: 'DELETE' }), onSuccess: refresh });
  const open = (next: TalentMapping | 'new') => {
    save.reset();
    setEditing(next);
  };

  if (editing) {
    return <TalentMappingForm initial={editing === 'new' ? undefined : editing}
      pending={save.isPending} error={save.error} onSubmit={(b) => save.mutate(b)} onCancel={() => setEditing(null)} />;
  }
  return (
    <>
      <div className="row"><button className="btn btn-primary" onClick={() => open('new')}>+ Tambah pemetaan</button></div>
      <ErrorBox error={remove.error} />
      <TalentMappingList mappings={mappings} onEdit={open} onDelete={(m) => remove.mutate(m)} busy={remove.isPending} />
    </>
  );
}

function GradesTab({ studentId }: { studentId: number }) {
  const subjects = useSubjects();
  const grades = useStudentGrades(studentId);
  const semesters = useStudentSemesters(studentId);
  if (subjects.isPending || grades.isPending || semesters.isPending) return <Loading />;
  if (!subjects.data || !grades.data || !semesters.data) return <ErrorBox error={subjects.error ?? grades.error ?? semesters.error} />;
  return <GradesForm subjects={subjects.data} initial={grades.data} semesters={semesters.data} studentId={studentId} />;
}

function AchievementsTab({ studentId }: { studentId: number }) {
  const list = useStudentAchievements(studentId);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Achievement | 'new' | null>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['student', studentId] });
    qc.invalidateQueries({ queryKey: ['reviews'] });
  };

  const save = useMutation({
    mutationFn: (body: AchievementInput) =>
      editing && editing !== 'new'
        ? api(`/teacher/achievements/${editing.id}`, { method: 'PUT', body })
        : api(`/teacher/students/${studentId}/achievements`, { method: 'POST', body }),
    onSuccess: () => {
      refresh();
      setEditing(null);
    },
  });
  const remove = useMutation({ mutationFn: (a: Achievement) => api(`/teacher/achievements/${a.id}`, { method: 'DELETE' }), onSuccess: refresh });
  const review = useMutation({
    mutationFn: ({ a, reason }: { a: Achievement; reason?: string }) =>
      api(`/teacher/achievements/${a.id}/${reason ? 'reject' : 'verify'}`, { method: 'POST', body: reason ? { reason } : undefined }),
    onSuccess: refresh,
  });
  const open = (next: Achievement | 'new') => {
    save.reset();
    setEditing(next);
  };

  if (editing) {
    return <AchievementForm initial={editing === 'new' ? undefined : editing} note="Prestasi yang diisi atau diubah guru langsung terverifikasi."
      pending={save.isPending} error={save.error} onSubmit={(b) => save.mutate(b)} onCancel={() => setEditing(null)} />;
  }
  return (
    <>
      <div className="row"><button className="btn btn-primary" onClick={() => open('new')}>+ Tambah prestasi</button></div>
      <ErrorBox error={remove.error ?? review.error} />
      {list.isPending ? <Loading /> : !list.data ? <ErrorBox error={list.error} /> : (
        <AchievementList achievements={list.data} onEdit={open} onDelete={(a) => remove.mutate(a)} busy={remove.isPending || review.isPending}
          actions={(a) => a.status !== 'verified' && (
            <ReviewActions busy={review.isPending} onVerify={() => review.mutate({ a })} onReject={(reason) => review.mutate({ a, reason })} />
          )} />
      )}
    </>
  );
}
