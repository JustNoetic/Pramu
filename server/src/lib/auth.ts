import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { sign, verify } from 'hono/jwt';
import { type Role, users } from '@pramu/shared/schema';
import type { AppEnv, AuthUser } from '../env';

const COOKIE = 'token';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const checkPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

export async function startSession(c: Context<AppEnv>, userId: number) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const token = await sign({ sub: userId, exp }, c.var.jwtSecret, 'HS256');
  setCookie(c, COOKIE, token, { httpOnly: true, sameSite: 'Lax', secure: c.var.secureCookie, path: '/', maxAge: MAX_AGE });
}

export const endSession = (c: Context<AppEnv>) => deleteCookie(c, COOKIE, { path: '/' });

async function readUserId(token: string, secret: string): Promise<number | null> {
  try {
    return Number((await verify(token, secret, 'HS256')).sub);
  } catch {
    return null;
  }
}

/** The user behind the session cookie, read fresh so deletions and role changes apply at once. */
async function readSession(c: Context<AppEnv>): Promise<AuthUser | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  const id = await readUserId(token, c.var.jwtSecret);
  const [user] = id === null
    ? []
    : await c.var.db.select({ id: users.id, email: users.email, role: users.role }).from(users).where(eq(users.id, id));
  if (!user) endSession(c); // expired, tampered, or the account is gone
  return user ?? null;
}

/** 401 without a valid session; 403 if `role` is given and doesn't match. */
export const requireAuth = (role?: Role) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const user = await readSession(c);
    if (!user) return c.json({ error: 'Silakan login terlebih dahulu' }, 401);
    if (role && user.role !== role) return c.json({ error: 'Akses ditolak' }, 403);
    c.set('user', user);
    await next();
  });
