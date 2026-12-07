import { useAssessmentItems, useMyAssessments, useMyMappings } from '../api/hooks';
import { AssessmentHistory, AssessmentProfile } from '../components/assessment';
import { TalentMappingList } from '../components/talentMapping';
import { ErrorBox, Loading, PageHeader } from '../components/ui';

/** Student's read-only view of what teachers assessed. */
export function AssessmentPage() {
  const items = useAssessmentItems();
  const assessments = useMyAssessments();
  const mappings = useMyMappings();
  if (items.isPending || assessments.isPending || mappings.isPending) return <Loading />;
  if (!items.data || !assessments.data || !mappings.data) return <ErrorBox error={items.error ?? assessments.error ?? mappings.error} />;

  const byKind = (kind: 'pancawaluya' | 'kompetensi') => assessments.data.filter((a) => a.kind === kind);

  return (
    <>
      <PageHeader title="Asesmen">
        Penilaian dari guru: karakter Pancawaluya dan kompetensi praktik perhotelan, skala 1–4. Profil memakai skor terbaru tiap indikator.
      </PageHeader>

      <div className="grid-2 summary">
        <section className="card stack">
          <h2>Pancawaluya</h2>
          <AssessmentProfile kind="pancawaluya" items={items.data} assessments={assessments.data} />
        </section>
        <section className="card stack">
          <h2>Kompetensi</h2>
          <AssessmentProfile kind="kompetensi" items={items.data} assessments={assessments.data} />
        </section>
      </div>

      <h2 className="section-title">Rekomendasi pembinaan</h2>
      <TalentMappingList mappings={mappings.data} />

      <h2 className="section-title">Riwayat Pancawaluya</h2>
      <AssessmentHistory assessments={byKind('pancawaluya')} items={items.data} />
      <h2 className="section-title">Riwayat Kompetensi</h2>
      <AssessmentHistory assessments={byKind('kompetensi')} items={items.data} />
    </>
  );
}
