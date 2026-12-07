#!/usr/bin/env sh
# PANCA TALENT: pasang dependensi, siapkan database PostgreSQL, jalankan API + client. Butuh Node.js 22.12+ & PostgreSQL.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js belum terpasang. Unduh versi LTS di https://nodejs.org lalu jalankan ulang."
  exit 1
fi
exec node scripts/start.mjs
