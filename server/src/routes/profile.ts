import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { findStudent } from './accounts';

/** Read-only: teachers maintain student data. */
export const profile = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await findStudent(c.var.db, c.var.user.id)));
