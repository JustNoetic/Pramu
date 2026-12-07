import { Hono } from 'hono';
import type { AppConfig, AppEnv } from './env';
import { requireAuth } from './lib/auth';
import { dbErrorResponse } from './lib/db-errors';
import { students } from './routes/accounts';
import { admin } from './routes/admin';
import { myAssessments, teacherAssessments } from './routes/assessments';
import { auth } from './routes/auth';
import { catalog } from './routes/catalog';
import { grades } from './routes/grades';
import { profile } from './routes/profile';
import { recommendations } from './routes/recommendations';

const me = new Hono<AppEnv>()
  .use(requireAuth('student'))
  .route('/profile', profile)
  .route('/grades', grades)
  .route('/recommendations', recommendations)
  .route('/', myAssessments);

/** Teacher area; admins may use it too. */
const teacher = new Hono<AppEnv>()
  .use(requireAuth(['teacher', 'admin']))
  .route('/students', students)
  .route('/', teacherAssessments);

export function createApp(config: AppConfig) {
  return new Hono<AppEnv>()
    .basePath('/api')
    .use(async (c, next) => {
      c.set('db', config.db);
      c.set('jwtSecret', config.jwtSecret);
      c.set('secureCookie', config.secureCookie);
      await next();
    })
    .onError((err, c) => {
      const mapped = dbErrorResponse(err);
      if (mapped) return c.json({ error: mapped.error }, mapped.status);
      console.error(err);
      return c.json({ error: 'Terjadi kesalahan pada server' }, 500);
    })
    .notFound((c) => c.json({ error: 'Tidak ditemukan' }, 404))
    .get('/health', (c) => c.json({ ok: true }))
    .route('/auth', auth)
    .route('/me', me)
    .route('/teacher', teacher)
    .route('/admin', admin)
    .route('/', catalog);
}

export type AppType = ReturnType<typeof createApp>;
