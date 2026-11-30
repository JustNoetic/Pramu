// One-command local run: check Node, install deps, create server/.env, migrate + seed, start API + client.
// Uses only Node built-ins so it works before `npm install`. Entry points: run.bat, run.sh, `npm start`.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const MIN_NODE = [22, 12]; // Vite 8 + `--env-file-if-exists`

const step = (msg) => console.log(`\n\x1b[36m▶ ${msg}\x1b[0m`);
const fail = (msg) => {
  console.error(`\n\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
};

// npm is npm.cmd on Windows, which needs a shell; args here are fixed literals, so joining is safe.
const npmCmd = (args) => (isWin ? ['npm ' + args.join(' '), []] : ['npm', args]);

/** Run an npm command to completion, inheriting output; abort on failure. */
function npm(args, label) {
  const r = spawnSync(...npmCmd(args), { cwd: root, stdio: 'inherit', shell: isWin });
  if (r.status !== 0) fail(`${label} gagal (exit ${r.status ?? r.signal}).`);
}

// 1. Node version
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1])) {
  fail(`Butuh Node.js ${MIN_NODE.join('.')}+ (terpasang: ${process.versions.node}). Unduh di https://nodejs.org`);
}

// 2. Dependencies (install when missing or package-lock.json changed since last install)
const installedLock = join(root, 'node_modules', '.package-lock.json');
const mtime = (p) => (existsSync(p) ? statSync(p).mtimeMs : 0);
if (!existsSync(installedLock) || mtime(join(root, 'package-lock.json')) > mtime(installedLock)) {
  step('Memasang dependensi (npm install)…');
  npm(['install', '--no-audit', '--no-fund'], 'npm install');
}

// 3. server/.env
const envPath = join(root, 'server', '.env');
if (!existsSync(envPath)) {
  step('Membuat server/.env (PGlite lokal, JWT_SECRET acak)…');
  const example = readFileSync(join(root, 'server', '.env.example'), 'utf8');
  writeFileSync(envPath, example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(32).toString('hex')}`));
}

// 4. Database
step('Migrasi database…');
npm(['run', 'db:migrate'], 'Migrasi');
step('Seed data…');
npm(['run', 'db:seed'], 'Seed');

// 5. Servers: API first, then the client once the API is listening.
const children = [];
function run(name, color, args, onLine) {
  const child = spawn(...npmCmd(args), { cwd: root, shell: isWin, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(child);
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    let buf = '';
    stream.on('data', (chunk) => {
      buf += chunk;
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const line of lines) {
        process.stdout.write(prefix + line + '\n');
        onLine?.(line);
      }
    });
  }
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`\n${prefix}berhenti (exit ${code}). Menghentikan semua…`);
      shutdown(code ?? 1);
    }
  });
  return child;
}

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const c of children) {
    if (c.exitCode !== null || !c.pid) continue;
    // shell:true on Windows wraps npm in cmd.exe; kill the whole tree.
    if (isWin) spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
    else c.kill('SIGINT');
  }
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

step('Menjalankan server (Ctrl+C untuk berhenti)…');
let clientStarted = false;
run('api', '35', ['run', 'dev:server'], (line) => {
  if (clientStarted || !line.includes('API: http')) return;
  clientStarted = true;
  run('web', '32', ['run', 'dev', '-w', 'client', '--', '--open']); // BROWSER=none disables --open
});
