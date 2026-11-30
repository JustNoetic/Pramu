// Usage: npm run db:make-admin -- <email>   (the user must have registered first)
import { users } from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { closeDb, db } from './client';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Pemakaian: npm run db:make-admin -- <email>');
  process.exit(1);
}

const [user] = await db.update(users).set({ role: 'admin' }).where(eq(users.email, email)).returning({ id: users.id });
console.log(user ? `${email} sekarang admin.` : `Pengguna ${email} tidak ditemukan. Daftar dulu lewat /auth/register.`);
await closeDb();
process.exitCode = user ? 0 : 1;
