// Maps Postgres constraint errors (wrapped by Drizzle in `cause`) to HTTP responses.
type PgError = { code: string; message: string };

function findPgError(err: unknown): PgError | null {
  for (let e = err; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const { code, message } = e as Partial<PgError>;
    if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) return { code, message: message ?? '' };
  }
  return null;
}

export function dbErrorResponse(err: unknown): { status: 400 | 409; error: string } | null {
  const pg = findPgError(err);
  if (!pg) return null;
  switch (pg.code) {
    case '23505': return { status: 409, error: 'Data dengan kode/kunci yang sama sudah ada' };
    case '23001': // restrict_violation (ON DELETE RESTRICT)
      return { status: 409, error: 'Data masih dipakai oleh data lain' };
    case '23503': // foreign_key_violation
      return pg.message.startsWith('insert or update')
        ? { status: 400, error: 'Data rujukan tidak ditemukan' }
        : { status: 409, error: 'Data masih dipakai oleh data lain' };
    case '23514': return { status: 400, error: 'Data tidak memenuhi aturan validasi' };
    default: return null;
  }
}
