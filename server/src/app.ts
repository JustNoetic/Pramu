import { Hono } from 'hono';
import { catalog } from './routes/catalog';

export const app = new Hono()
  .basePath('/api')
  .get('/health', (c) => c.json({ ok: true }))
  .route('/', catalog);

export type AppType = typeof app;
