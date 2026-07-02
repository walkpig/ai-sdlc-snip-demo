#!/usr/bin/env node
/**
 * scripts/build-bundle.mjs
 *
 * Assembles a self-contained Snip "bundle" from the three sub-layers:
 *   backend/server.js  +  cli/cli.js  +  frontend build output
 *
 * Usage:
 *   node scripts/build-bundle.mjs          # build + commit locally
 *   node scripts/build-bundle.mjs --push   # also push bundle branch + main
 *
 * The script is a safe no-op when nothing has changed (it checks the staged
 * diff before every git commit and skips if empty).
 */

import { execFileSync, spawnSync } from 'child_process';
import { cpSync, existsSync, rmSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const PUSH = process.argv.includes('--push');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ── helpers ──────────────────────────────────────────────────────────────────

/** Run a git command with args-as-array (no shell quoting hazards). */
function git(args, cwd = ROOT) {
  console.log(`  $ git ${args.join(' ')}`);
  execFileSync('git', args, { cwd, stdio: 'inherit' });
}

/** Capture stdout from a git command. */
function gitOut(args, cwd = ROOT) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

/** Run a shell command (for npm / npx which need PATH resolution). */
function sh(cmd, cwd = ROOT) {
  console.log(`  $ ${cmd}`);
  const r = spawnSync(cmd, { shell: true, cwd, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`Command failed (exit ${r.status}): ${cmd}`);
}

/**
 * Stage paths (default: all with -A), commit only if the staged diff is
 * non-empty.  Pass an explicit paths array to avoid staging unrelated files.
 * Returns true when a commit was made.
 */
function safeCommit(cwd, message, addArgs = ['-A']) {
  git(['add', ...addArgs], cwd);
  const staged = gitOut(['diff', '--cached', '--name-only'], cwd);
  if (!staged) {
    console.log('  → nothing to commit, skipping.');
    return false;
  }
  git(
    ['-c', 'user.email=ci@snip.local', '-c', 'user.name=Snip CI',
     'commit', '-m', message],
    cwd,
  );
  return true;
}

// ── 1. Update backend / frontend / cli to their branch tips ──────────────────
console.log('\n══ 1. Updating backend / frontend / cli submodules');
git(['submodule', 'update', '--init', '--remote', 'backend', 'frontend', 'cli']);

// ── 2. Build the Angular frontend ────────────────────────────────────────────
console.log('\n══ 2. Building frontend (npm install + ng build)');
const FE = join(ROOT, 'frontend');
sh('npm install', FE);
sh('npx ng build', FE);

const INDEX = join(FE, 'dist', 'snip-frontend', 'browser', 'index.html');
if (!existsSync(INDEX)) throw new Error(`Build verification FAILED — missing: ${INDEX}`);
console.log(`  ✓ ${INDEX}`);

// ── 3. Assemble bundle/ ───────────────────────────────────────────────────────
console.log('\n══ 3. Assembling bundle/');
const BD     = join(ROOT, 'bundle');
const PUBLIC = join(BD, 'public');

// Source files from other sub-layers
cpSync(join(ROOT, 'backend', 'server.js'), join(BD, 'server.js'));
cpSync(join(ROOT, 'cli',     'cli.js'),    join(BD, 'cli.js'));

// Frontend build output → bundle/public/
if (existsSync(PUBLIC)) rmSync(PUBLIC, { recursive: true, force: true });
cpSync(join(FE, 'dist', 'snip-frontend', 'browser'), PUBLIC, { recursive: true });

// .env — Bun auto-loads this; PUBLIC_DIR flips the server into "serve UI" mode
writeFileSync(join(BD, '.env'), 'PUBLIC_DIR=./public\n');

// package.json — NO "type" field so cli.js runs under plain node
writeFileSync(
  join(BD, 'package.json'),
  JSON.stringify(
    { name: 'snip-bundle', version: '1.0.0', scripts: { start: 'bun server.js' } },
    null, 2,
  ) + '\n',
);

// Dockerfile
writeFileSync(
  join(BD, 'Dockerfile'),
  [
    'FROM oven/bun:1-alpine',
    'WORKDIR /app',
    'COPY . .',
    'ENV PORT=3000',
    'EXPOSE 3000',
    'CMD bun server.js',
    '',
  ].join('\n'),
);

// .dockerignore
writeFileSync(join(BD, '.dockerignore'), ['node_modules', '.git', ''].join('\n'));

// railway.json — tells Railway to build with the Dockerfile
writeFileSync(
  join(BD, 'railway.json'),
  JSON.stringify(
    {
      $schema: 'https://railway.app/railway.schema.json',
      build:  { builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' },
      deploy: { startCommand: 'bun server.js', restartPolicyType: 'ON_FAILURE' },
    },
    null, 2,
  ) + '\n',
);

console.log('  ✓ server.js  cli.js  public/  .env  package.json  Dockerfile  .dockerignore  railway.json');

// ── 4. Commit inside bundle/ ──────────────────────────────────────────────────
console.log('\n══ 4. Committing bundle/');
const ts = new Date().toISOString().slice(0, 19).replace('T', ' ');
safeCommit(BD, `chore: bundle ${ts}`);

// Always push when --push (git push is a no-op if already up-to-date)
if (PUSH) {
  console.log('  → pushing bundle branch (HEAD:bundle)');
  // Submodule is in detached HEAD — push explicitly to the named branch
  git(['push', 'origin', 'HEAD:bundle'], BD);
}

// ── 5. Bump submodule pointers in the superproject ───────────────────────────
console.log('\n══ 5. Bumping superproject submodule pointers');
// Targeted add — never accidentally stage node_modules / dist / .angular
safeCommit(ROOT, `chore: bump submodules ${ts}`, ['backend', 'frontend', 'cli', 'bundle']);

if (PUSH) {
  console.log('  → pushing main');
  git(['push', 'origin', 'main']);
}

console.log('\n══ Done ════════════════════════════════════════════════════════\n');
