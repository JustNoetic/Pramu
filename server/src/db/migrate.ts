// Applies drizzle/ migrations to whichever database client.ts picked (Postgres or local PGlite).
import { closeDb, isLocalDb, migrateDb } from './client';

await migrateDb();
console.log(`Migrasi selesai (${isLocalDb ? 'PGlite lokal' : 'Postgres'}).`);
await closeDb();
