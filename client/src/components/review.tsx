// Verification UI shared by grade semesters and achievements.
import type { ReviewStatus } from '@panca-talent/shared';
import { type FormEvent, useState } from 'react';
import { reviewStatusLabel } from '../lib/labels';

const shortLabel: Record<ReviewStatus, string> = { pending: 'Menunggu', verified: 'Terverifikasi', rejected: 'Ditolak' };

export const StatusBadge = ({ status, short }: { status: ReviewStatus; short?: boolean }) => (
  <span className={`chip status status-${status}`} title={reviewStatusLabel[status]}>{(short ? shortLabel : reviewStatusLabel)[status]}</span>
);

/** "Verifikasi" + "Tolak"; rejecting asks for a reason inline. */
export function ReviewActions({ onVerify, onReject, busy, canVerify = true }: {
  onVerify: () => void;
  onReject: (reason: string) => void;
  busy?: boolean;
  canVerify?: boolean;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onReject(reason.trim());
    setRejecting(false);
    setReason('');
  };

  if (rejecting) {
    return (
      <form className="row reject-form" onSubmit={submit}>
        <input autoFocus placeholder="Alasan penolakan" aria-label="Alasan penolakan" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
        <button className="btn btn-small btn-danger" disabled={busy || !reason.trim()}>Tolak</button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => setRejecting(false)}>Batal</button>
      </form>
    );
  }
  return (
    <span className="row review-actions">
      {canVerify && <button type="button" className="btn btn-small btn-primary" disabled={busy} onClick={onVerify}>Verifikasi</button>}
      <button type="button" className="btn btn-small" disabled={busy} onClick={() => setRejecting(true)}>Tolak</button>
    </span>
  );
}
