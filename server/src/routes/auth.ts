import { changePasswordSchema, loginSchema } from '@panca-talent/shared';
import { users } from '@panca-talent/shared/schema';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { checkPassword, endSession, hashPassword, requireAuth, sessionUser, startSession } from '../lib/auth';
import { validate } from '../lib/validate';

const pending = requireAuth(undefined, { allowPasswordChange: true });

export const auth = new Hono<AppEnv>()
  .post('/login', validate('json', loginSchema), async (c) => {
    const { login, password } = c.req.valid('json');
    // Emails contain "@", NIS never does.
    const where = login.includes('@') ? eq(users.email, login.toLowerCase()) : eq(users.nis, login);
    const [user] = await c.var.db.select({ ...sessionUser, passwordHash: users.passwordHash }).from(users).where(where);
    if (!user || !(await checkPassword(password, user.passwordHash))) {
      return c.json({ error: 'Email/NIS atau kata sandi salah' }, 401);
    }
    await startSession(c, user.id);
    const { passwordHash: _, ...publicUser } = user;
    return c.json(publicUser);
  })
  .post('/logout', (c) => {
    endSession(c);
    return c.body(null, 204);
  })
  .get('/me', pending, (c) => c.json(c.var.user))
  .post('/password', pending, validate('json', changePasswordSchema), async (c) => {
    const { currentPassword, newPassword } = c.req.valid('json');
    const { db, user } = c.var;
    const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
    if (!row || !(await checkPassword(currentPassword, row.passwordHash))) {
      return c.json({ error: 'Kata sandi lama salah' }, 400);
    }
    if (currentPassword === newPassword) return c.json({ error: 'Kata sandi baru harus berbeda dari yang lama' }, 400);
    const [updated] = await db.update(users)
      .set({ passwordHash: await hashPassword(newPassword), mustChangePassword: false })
      .where(eq(users.id, user.id))
      .returning(sessionUser);
    return c.json(updated);
  });
