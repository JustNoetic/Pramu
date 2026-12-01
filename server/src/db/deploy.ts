// Build-time DB setup for serverless deploys: migrate, then seed only a brand-new database.
// Run with a direct (non-pooled) DATABASE_URL; see scripts/build-vercel.mjs.
import { closeDb, db, isLocalDb, migrateDb } from './client';
import { seedIfEmpty } from './seed';

if (isLocalDb) throw new Error('DATABASE_URL belum di-set: deploy butuh Postgres (Neon)');
await migrateDb();
console.log('Migrasi selesai.');
console.log((await seedIfEmpty(db)) ? 'Database kosong → seed awal selesai.' : 'Data sudah ada, seed dilewati.');
await closeDb();
