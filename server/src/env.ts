import type { User } from '@panca-talent/shared';
import type { Db } from './db/client';

export type AuthUser = User;

export type AppConfig = { db: Db; jwtSecret: string; secureCookie: boolean };

/** Hono env: per-request variables. `user` is only set behind requireAuth. */
export type AppEnv = { Variables: AppConfig & { user: AuthUser } };
