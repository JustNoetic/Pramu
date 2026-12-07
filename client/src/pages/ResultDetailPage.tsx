import type { Career, RecommendationItem } from '@panca-talent/shared';
import { Link, useParams } from 'react-router';
import { useCareers, useRecommendation, useRecommendations } from '../api/hooks';
import { ErrorBox, Loading, Meter, PageHeader } from '../components/ui';
import { departmentLabel, formatDate, percent } from '../lib/labels';

const TOP = 3;

export function ResultDetailPage() {
  const id = Number(useParams().id);
  const rec = useRecommendation(id);
  const careers = useCareers();
  const history = useRecommendations();
  if (rec.isPending) return <Loading />;
  if (rec.error) return <ErrorBox error={rec.error} />;

  const careerById = new Map((careers.data ?? []).map((c) => [c.id, c]));
  const [top, rest] = [rec.data.items.slice(0, TOP), rec.data.items.slice(TOP)];

  return (
    <>
      <PageHeader title="Rekomendasi karier">
        Dihitung {formatDate(rec.data.createdAt)} dari nilai rapormu.
        {(history.data?.length ?? 0) > 1 && <> · <Link to="/hasil">Riwayat</Link></>}
        {' · '}<Link to="/nilai">Ubah nilai</Link>
      </PageHeader>

      <section className="top-picks">
        {top.map((item) => <CareerCard key={item.career.id} item={item} info={careerById.get(item.career.id)} featured />)}
      </section>

      <h2 className="section-title">Karier lainnya</h2>
      <section className="stack">
        {rest.map((item) => <CareerCard key={item.career.id} item={item} info={careerById.get(item.career.id)} />)}
      </section>

      <p className="muted small footnote">
        Skor = kecocokan kemampuanmu (dari nilai mapel semester yang sudah diverifikasi guru) dengan kebutuhan jabatan, dikurangi bila ada kemampuan di bawah syarat minimum.
        Versi algoritma: {rec.data.algoVersion}.
      </p>
    </>
  );
}

function CareerCard({ item, info, featured }: { item: RecommendationItem; info?: Career; featured?: boolean }) {
  const below = item.breakdown.filter((b) => b.belowMin).length;
  return (
    <details className={`card career ${featured ? 'career-featured' : ''} ${item.rank === 1 ? 'career-top' : ''}`} open={featured}>
      <summary>
        <span className="rank">{item.rank}</span>
        <span className="career-main">
          <span className="career-title">{item.career.title}</span>
          <span className="career-meta">
            <span className={`chip dept-${item.career.department}`}>{departmentLabel[item.career.department]}</span>
            {item.career.kkniLevel && <span className="muted small">KKNI jenjang {item.career.kkniLevel}</span>}
            {below > 0 && <span className="warn small">{below} kemampuan di bawah minimum</span>}
          </span>
        </span>
        <span className="score">
          <strong>{percent(item.score)}<small>/100</small></strong>
          <Meter value={item.score} />
        </span>
      </summary>

      <div className="career-body">
        {info && (
          <>
            <p>{info.description}</p>
            <p className="small"><span className="muted">Jenjang karier:</span> {info.nextPath}</p>
          </>
        )}
        <div className="table-scroll">
          <table className="breakdown">
            <thead>
              <tr><th>Kemampuan</th><th>Nilaimu</th><th className="num">Min.</th><th className="num">Bobot</th></tr>
            </thead>
            <tbody>
              {[...item.breakdown].sort((a, b) => b.weight - a.weight).map((b) => (
                <tr key={b.abilityId} className={b.belowMin ? 'row-warn' : ''}>
                  <td>{b.name}</td>
                  <td className="meter-cell">
                    {b.level === null ? <span className="muted small">Belum ada nilai pendukung</span> : (
                      <><Meter value={b.level} min={b.minLevel} tone={b.belowMin ? 'warn' : 'ok'} /> <span className="num">{percent(b.level)}</span></>
                    )}
                  </td>
                  <td className="num">{b.minLevel > 0 ? percent(b.minLevel) : '—'}</td>
                  <td className="num">{b.weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  );
}
