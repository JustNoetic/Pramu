import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { sign, verify } from 'hono/jwt';
import { type Role, users } from '@panca-talent/shared/schema';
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

/** Columns safe to send to the client (GET /auth/me). */
export const sessionUser = {
  id: users.id,
  role: users.role,
  name: users.name,
  email: users.email,
  nis: users.nis,
  mustChangePassword: users.mustChangePassword,
};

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
    : await c.var.db.select(sessionUser).from(users).where(eq(users.id, id));
  if (!user) endSession(c); // expired, tampered, or the account is gone
  return user ?? null;
}

type AuthOptions = {
  /** Let accounts that still have to change their password through (only /auth/me, /auth/password). */
  allowPasswordChange?: boolean;
};

/**
 * 401 without a valid session; 403 if the role isn't in `roles`, or while the account
 * still has to replace the password a staff member set for it.
 */
export const requireAuth = (roles?: Role | Role[], { allowPasswordChange = false }: AuthOptions = {}) => {
  const allowed = roles === undefined ? null : ([] as Role[]).concat(roles);
  return createMiddleware<AppEnv>(async (c, next) => {
    const user = await readSession(c);
    if (!user) return c.json({ error: 'Silakan login terlebih dahulu' }, 401);
    if (allowed && !allowed.includes(user.role)) return c.json({ error: 'Akses ditolak' }, 403);
    if (user.mustChangePassword && !allowPasswordChange) {
      return c.json({ error: 'Ganti kata sandi terlebih dahulu', code: 'password_change_required' as const }, 403);
    }
    c.set('user', user);
    await next();
  });
};
