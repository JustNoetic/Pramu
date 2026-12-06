// Account management: admin → teachers, teacher/admin → students. Nobody self-registers.
// New accounts and password resets set must_change_password, so the owner picks their own password.
import { resetPasswordSchema, type Student, studentSchema, studentUpdateSchema, teacherSchema, teacherUpdateSchema } from '@panca-talent/shared';
import { studentProfiles, users } from '@panca-talent/shared/schema';
import { and, asc, eq, ne, type SQL } from 'drizzle-orm';
import { Hono } from 'hono';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { hashPassword } from '../lib/auth';
import { idParam } from '../lib/crud';
import { validate } from '../lib/validate';

const studentColumns = {
  id: users.id,
  name: users.name,
  nis: users.nis,
  className: studentProfiles.className,
  graduationYear: studentProfiles.graduationYear,
  gender: studentProfiles.gender,
  mustChangePassword: users.mustChangePassword,
};
const teacherColumns = { id: users.id, name: users.name, email: users.email, mustChangePassword: users.mustChangePassword };

const isStudent = eq(users.role, 'student');
const isTeacher = eq(users.role, 'teacher');

export async function findStudent(db: Db, id: number): Promise<Student | null> {
  const [row] = await db.select(studentColumns).from(users)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .where(and(isStudent, eq(users.id, id)));
  return (row as Student | undefined) ?? null;
}

/** True when another account already uses this login (email or NIS). */
async function loginTaken(db: Db, column: typeof users.email | typeof users.nis, value: string, exceptId?: number) {
  const where: SQL[] = [eq(column, value)];
  if (exceptId !== undefined) where.push(ne(users.id, exceptId));
  const [row] = await db.select({ id: users.id }).from(users).where(and(...where)).limit(1);
  return !!row;
}

const nisTaken = 'NIS sudah terdaftar';
const emailTaken = 'Email sudah terdaftar';

/** POST /:id/reset-password and DELETE /:id for one role. */
function manage(role: SQL, notFound: string) {
  return new Hono<AppEnv>()
    .post('/:id/reset-password', idParam, validate('json', resetPasswordSchema), async (c) => {
      const [row] = await c.var.db.update(users)
        .set({ passwordHash: await hashPassword(c.req.valid('json').password), mustChangePassword: true })
        .where(and(role, eq(users.id, c.req.valid('param').id)))
        .returning({ id: users.id });
      return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
    })
    .delete('/:id', idParam, async (c) => {
      const [row] = await c.var.db.delete(users).where(and(role, eq(users.id, c.req.valid('param').id))).returning({ id: users.id });
      return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
    });
}

const studentNotFound = 'Siswa tidak ditemukan';

export const students = new Hono<AppEnv>()
  .get('/', async (c) =>
    c.json(await c.var.db.select(studentColumns).from(users)
      .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
      .where(isStudent)
      .orderBy(asc(users.name), asc(users.id))))
  .get('/:id', idParam, async (c) => {
    const student = await findStudent(c.var.db, c.req.valid('param').id);
    return student ? c.json(student) : c.json({ error: studentNotFound }, 404);
  })
  .post('/', validate('json', studentSchema), async (c) => {
    const { db } = c.var;
    const { name, nis, password, ...profile } = c.req.valid('json');
    if (await loginTaken(db, users.nis, nis)) return c.json({ error: nisTaken }, 409);
    const passwordHash = await hashPassword(password);
    const id = await db.transaction(async (tx) => {
      const [user] = await tx.insert(users).values({ role: 'student', name, nis, passwordHash }).returning({ id: users.id });
      await tx.insert(studentProfiles).values({ ...profile, userId: user!.id });
      return user!.id;
    });
    return c.json(await findStudent(db, id), 201);
  })
  .patch('/:id', idParam, validate('json', studentUpdateSchema), async (c) => {
    const { db } = c.var;
    const { id } = c.req.valid('param');
    const { name, nis, ...profile } = c.req.valid('json');
    if (!(await findStudent(db, id))) return c.json({ error: studentNotFound }, 404);
    if (nis !== undefined && (await loginTaken(db, users.nis, nis, id))) return c.json({ error: nisTaken }, 409);
    await db.transaction(async (tx) => {
      const account = { ...(name !== undefined && { name }), ...(nis !== undefined && { nis }) };
      if (Object.keys(account).length) await tx.update(users).set(account).where(eq(users.id, id));
      if (Object.keys(profile).length) {
        await tx.insert(studentProfiles).values({ ...profile, userId: id })
          .onConflictDoUpdate({ target: studentProfiles.userId, set: profile });
      }
    });
    return c.json(await findStudent(db, id));
  })
  .route('/', manage(isStudent, studentNotFound));

const teacherNotFound = 'Guru tidak ditemukan';

export const teachers = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await c.var.db.select(teacherColumns).from(users).where(isTeacher).orderBy(asc(users.name), asc(users.id))))
  .post('/', validate('json', teacherSchema), async (c) => {
    const { db } = c.var;
    const { name, email, password } = c.req.valid('json');
    if (await loginTaken(db, users.email, email)) return c.json({ error: emailTaken }, 409);
    const [row] = await db.insert(users)
      .values({ role: 'teacher', name, email, passwordHash: await hashPassword(password) })
      .returning(teacherColumns);
    return c.json(row, 201);
  })
  .patch('/:id', idParam, validate('json', teacherUpdateSchema), async (c) => {
    const { db } = c.var;
    const { id } = c.req.valid('param');
    const input = c.req.valid('json');
    if (!Object.keys(input).length) return c.json({ error: 'Tidak ada perubahan' }, 400);
    if (input.email !== undefined && (await loginTaken(db, users.email, input.email, id))) return c.json({ error: emailTaken }, 409);
    const [row] = await db.update(users).set(input).where(and(isTeacher, eq(users.id, id))).returning(teacherColumns);
    return row ? c.json(row) : c.json({ error: teacherNotFound }, 404);
  })
  .route('/', manage(isTeacher, teacherNotFound));
