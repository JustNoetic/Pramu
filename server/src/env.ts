import type { Role } from '@pramu/shared/schema';
import type { Db } from './db/client';

export type AuthUser = { id: number; email: string; role: Role };

export type AppConfig = { db: Db; jwtSecret: string; secureCookie: boolean };

/** Hono env: per-request variables. `user` is only set behind requireAuth. */
export type AppEnv = { Variables: AppConfig & { user: AuthUser } };
