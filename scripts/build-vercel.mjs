// Vercel build (`npm run vercel-build`), producing .vercel/output (Build Output API v3):
//   static/                   client/dist (served by Vercel's CDN)
//   functions/api.func/       the Hono API bundled into one file (server/src/vercel.ts)
//   config.json               routes: files first, /api/* → function, everything else → index.html
// Also migrates the DB and seeds it if empty, using Neon's direct URL (DATABASE_URL_UNPOOLED).
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.vercel', 'output');

// Local runs: pick up server/.env like the other scripts do (on Vercel, env comes from the project).
try { process.loadEnvFile(join(root, 'server', '.env')); } catch {}

function sh(cmd, env = process.env) {
  console.log(`\n▶ ${cmd}`);
  const r = spawnSync(cmd, { cwd: root, stdio: 'inherit', shell: true, env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const directUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!directUrl) {
  console.error('✖ DATABASE_URL / DATABASE_URL_UNPOOLED belum di-set di Vercel → Settings → Environment Variables');
  process.exit(1);
}

// 1. Database: migrations + first-time seed (direct connection; the pooler is for the app).
sh('npx tsx server/src/db/deploy.ts', { ...process.env, DATABASE_URL: directUrl });

// 2. Client.
sh('npm run build -w client');

// 3. Assemble .vercel/output.
rmSync(out, { recursive: true, force: true });
cpSync(join(root, 'client', 'dist'), join(out, 'static'), { recursive: true });

const fn = join(out, 'functions', 'api.func');
mkdirSync(fn, { recursive: true });
console.log('\n▶ esbuild server/src/vercel.ts');
await build({
  entryPoints: [join(root, 'server', 'src', 'vercel.ts')],
  outfile: join(fn, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  logLevel: 'warning',
  // Some bundled CommonJS deps call require() on Node built-ins; give the ESM bundle a real require.
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
writeFileSync(join(fn, '.vc-config.json'), JSON.stringify({
  runtime: 'nodejs22.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false, // leave the request body stream untouched for Hono
  regions: ['sin1'], // Singapore; keep Neon in AWS ap-southeast-1
}, null, 2));

writeFileSync(join(out, 'config.json'), JSON.stringify({
  version: 3,
  routes: [
    { src: '/assets/(.*)', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
    { handle: 'filesystem' },
    { src: '/api(?:/.*)?', dest: '/api' },
    { src: '/(.*)', dest: '/index.html' }, // SPA fallback for client routes like /hasil/:id
  ],
}, null, 2));

console.log('\n✔ .vercel/output siap');
