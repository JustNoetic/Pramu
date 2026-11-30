import type { ReactNode } from 'react';
import { errorMessages } from '../api/client';

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const [first, ...rest] = errorMessages(error);
  return (
    <div className="alert alert-error" role="alert">
      <strong>{first}</strong>
      {rest.length > 0 && (
        <ul>
          {rest.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      )}
    </div>
  );
}

export const Notice = ({ children }: { children: ReactNode }) => <div className="alert alert-ok" role="status">{children}</div>;

export const Loading = () => <p className="muted">Memuat…</p>;

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {children && <div className="page-header-desc">{children}</div>}
    </header>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/** Horizontal 0–1 bar with optional minimum marker. */
export function Meter({ value, min, tone }: { value: number | null; min?: number; tone?: 'ok' | 'warn' }) {
  return (
    <span className={`meter ${tone ? `meter-${tone}` : ''}`}>
      <span className="meter-fill" style={{ width: `${(value ?? 0) * 100}%` }} />
      {min !== undefined && min > 0 && <span className="meter-min" style={{ left: `${min * 100}%` }} title={`Minimum ${Math.round(min * 100)}`} />}
    </span>
  );
}
