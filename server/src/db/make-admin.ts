// Usage: npm run db:make-admin -- <email> [name]
// Creates an admin with a random temporary password (printed once), or resets an existing admin's password.
// Accounts are never self-registered, so this is how the first admin gets in on a real Postgres database.
import { users } from '@panca-talent/shared/schema';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../lib/auth';
import { closeDb, db } from './client';

const email = process.argv[2]?.trim().toLowerCase();
const name = process.argv.slice(3).join(' ').trim() || 'Admin';
if (!email || !email.includes('@')) {
  console.error('Pemakaian: npm run db:make-admin -- <email> [nama]');
  process.exit(1);
}

const password = randomBytes(9).toString('base64url');
const passwordHash = await hashPassword(password);
const [existing] = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.email, email));

if (existing && existing.role !== 'admin') {
  console.error(`${email} sudah dipakai akun ${existing.role}. Pakai email lain.`);
  process.exitCode = 1;
} else {
  if (existing) await db.update(users).set({ passwordHash, mustChangePassword: true }).where(eq(users.id, existing.id));
  else await db.insert(users).values({ role: 'admin', name, email, passwordHash, mustChangePassword: true });
  console.log(`${existing ? 'Kata sandi admin direset' : 'Admin dibuat'}: ${email}`);
  console.log(`Kata sandi sementara: ${password}  (wajib diganti saat login pertama)`);
}
await closeDb();
