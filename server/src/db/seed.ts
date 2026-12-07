// Upserts seed data by code. Re-running resets seeded rows to defaults; admin-added rows are kept.
import {
  abilities,
  assessmentItems,
  careerAbilities,
  itemAbilities,
  careers,
  subjectAbilities,
  subjects,
  users,
} from '@panca-talent/shared/schema';
import { type SQL, sql } from 'drizzle-orm';
import { pathToFileURL } from 'node:url';
import { hashPassword } from '../lib/auth';
import type { Db } from './client';
import * as data from './seed-data';

/** `set` clause for upserts: col = excluded.col (camelCase key → snake_case column). */
const excluded = <K extends string>(...cols: K[]) =>
  Object.fromEntries(cols.map((c) => [c, sql.raw(`excluded.${c.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)}`)])) as Record<K, SQL>;

const idMap = (rows: { id: number; code: string }[]) => new Map(rows.map((r) => [r.code, r.id]));
const need = (map: Map<string, number>, code: string) => {
  const id = map.get(code);
  if (id === undefined) throw new Error(`Seed: kode tidak dikenal "${code}"`);
  return id;
};

export async function seed(db: Db) {
  await db.transaction(async (tx) => {
    const abilityIds = idMap(
      await tx.insert(abilities).values(data.abilities)
        .onConflictDoUpdate({ target: abilities.code, set: excluded('name', 'type', 'department') })
        .returning({ id: abilities.id, code: abilities.code }),
    );

    // Parents first so children can reference them.
    const subjectSet = excluded('name', 'group', 'classFrom', 'classTo', 'parentId');
    const parents = data.subjects.filter((s) => !s.parent);
    const subjIds = idMap(
      await tx.insert(subjects).values(parents.map(({ parent, ...s }) => ({ ...s, parentId: null })))
        .onConflictDoUpdate({ target: subjects.code, set: subjectSet })
        .returning({ id: subjects.id, code: subjects.code }),
    );
    const children = data.subjects.filter((s) => s.parent);
    for (const row of await tx.insert(subjects)
      .values(children.map(({ parent, ...s }) => ({ ...s, parentId: need(subjIds, parent!) })))
      .onConflictDoUpdate({ target: subjects.code, set: subjectSet })
      .returning({ id: subjects.id, code: subjects.code })) {
      subjIds.set(row.code, row.id);
    }

    await tx.insert(subjectAbilities)
      .values(data.subjectAbilities.map(([s, k, weight]) => ({ subjectId: need(subjIds, s), abilityId: need(abilityIds, k), weight })))
      .onConflictDoUpdate({ target: [subjectAbilities.subjectId, subjectAbilities.abilityId], set: excluded('weight') });

    const careerIds = idMap(
      await tx.insert(careers).values(data.careers.map(({ abilities: _, ...c }) => c))
        .onConflictDoUpdate({ target: careers.code, set: excluded('title', 'department', 'kkniLevel', 'description', 'nextPath') })
        .returning({ id: careers.id, code: careers.code }),
    );

    await tx.insert(careerAbilities)
      .values(data.careers.flatMap((c) =>
        c.abilities.map(([k, weight, minLevel]) => ({ careerId: need(careerIds, c.code), abilityId: need(abilityIds, k), weight, minLevel })),
      ))
      .onConflictDoUpdate({ target: [careerAbilities.careerId, careerAbilities.abilityId], set: excluded('weight', 'minLevel') });

    const itemIds = idMap(
      await tx.insert(assessmentItems).values(data.assessmentItems.map(({ abilities: _, ...item }, sort) => ({ ...item, sort })))
        .onConflictDoUpdate({ target: assessmentItems.code, set: excluded('kind', 'group', 'name', 'sort') })
        .returning({ id: assessmentItems.id, code: assessmentItems.code }),
    );

    await tx.insert(itemAbilities)
      .values(data.assessmentItems.flatMap((item) =>
        item.abilities.map(([k, weight]) => ({ itemId: need(itemIds, item.code), abilityId: need(abilityIds, k), weight })),
      ))
      .onConflictDoUpdate({ target: [itemAbilities.itemId, itemAbilities.abilityId], set: excluded('weight') });
  });
}

/**
 * Seeds only a brand-new database (no careers yet). Used on production boot: a plain `seed` on every
 * restart would reset admin edits to seeded rows. Returns whether it seeded.
 */
export async function seedIfEmpty(db: Db) {
  const [row] = await db.select({ id: careers.id }).from(careers).limit(1);
  if (row) return false;
  await seed(db);
  return true;
}

/** Demo admin for the local PGlite database only, so a fresh checkout can open /admin right away. */
export const DEMO_ADMIN = { email: 'admin@pancatalent.local', password: 'admin12345' };

export async function seedDemoAdmin(db: Db) {
  await db.insert(users)
    .values({
      role: 'admin',
      name: 'Admin Demo',
      email: DEMO_ADMIN.email,
      passwordHash: await hashPassword(DEMO_ADMIN.password),
      mustChangePassword: false,
    })
    .onConflictDoNothing({ target: users.email });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { closeDb, db, isLocalDb } = await import('./client');
  await seed(db);
  if (isLocalDb) await seedDemoAdmin(db);
  console.log(isLocalDb ? `Seed selesai. Admin demo: ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}` : 'Seed selesai.');
  await closeDb();
}
