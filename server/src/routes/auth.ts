import { credentialsSchema } from '@pramu/shared';
import { users } from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { checkPassword, endSession, hashPassword, requireAuth, startSession } from '../lib/auth';
import { validate } from '../lib/validate';

const publicUser = { id: users.id, email: users.email, role: users.role };

export const auth = new Hono<AppEnv>()
  .post('/register', validate('json', credentialsSchema), async (c) => {
    const { email, password } = c.req.valid('json');
    const [user] = await c.var.db.insert(users)
      .values({ email, passwordHash: await hashPassword(password) }) // role default: student
      .onConflictDoNothing({ target: users.email })
      .returning(publicUser);
    if (!user) return c.json({ error: 'Email sudah terdaftar' }, 409);
    await startSession(c, user.id);
    return c.json(user, 201);
  })
  .post('/login', validate('json', credentialsSchema), async (c) => {
    const { email, password } = c.req.valid('json');
    const [user] = await c.var.db.select().from(users).where(eq(users.email, email));
    if (!user || !(await checkPassword(password, user.passwordHash))) {
      return c.json({ error: 'Email atau kata sandi salah' }, 401);
    }
    await startSession(c, user.id);
    return c.json({ id: user.id, email: user.email, role: user.role });
  })
  .post('/logout', (c) => {
    endSession(c);
    return c.body(null, 204);
  })
  .get('/me', requireAuth(), (c) => c.json(c.var.user));
