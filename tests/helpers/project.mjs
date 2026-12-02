// Temporary copies of the project in .tmp/ so unit tests can build, break content and run
// the release gate without touching the real content/ files or the real dist/.

import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { PROJECT_DIR, TMP_DIR } from './paths.mjs';

/** Copies src/, content/, assets/ and package.json into a fresh directory under .tmp/. */
export function copyProject(label) {
  mkdirSync(TMP_DIR, { recursive: true });
  const dir = mkdtempSync(path.join(TMP_DIR, `unit-${label}-`));
  for (const name of ['src', 'content', 'assets']) {
    cpSync(path.join(PROJECT_DIR, name), path.join(dir, name), { recursive: true });
  }
  copyFileSync(path.join(PROJECT_DIR, 'package.json'), path.join(dir, 'package.json'));
  return dir;
}

export function removeDir(dir) {
  if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

/** Runs `node src/build.mjs [args]` inside a copy. */
export function build(dir, args = []) {
  return spawnSync(process.execPath, ['src/build.mjs', ...args], { cwd: dir, encoding: 'utf8' });
}

/** Runs an npm script inside a copy (shell needed for npm.cmd on Windows). */
export function npmRun(dir, script) {
  return spawnSync(`npm run ${script}`, { cwd: dir, encoding: 'utf8', shell: true });
}

/** All files under `dir`, as forward-slash paths relative to it. */
export function listFiles(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}
