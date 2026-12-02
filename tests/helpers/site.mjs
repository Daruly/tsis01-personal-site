// Site map and content expectations shared by the tests (design section 1), plus the
// local server for the browser tests. The page list is written out here on purpose,
// independent of src/config.mjs, so a routing bug in the build cannot hide itself.

import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { CONTACT_FIXTURE, CONTENT_DIR, PROJECT_DIR, TMP_DIR } from './paths.mjs';
import { removeDir } from './project.mjs';

export const LANGS = ['kk', 'ru', 'en'];
export const ENDONYMS = { kk: 'Қазақша', ru: 'Русский', en: 'English' };

/** The six main pages in navigation order; slugs are English in every language (D-02). */
export const MAIN_PAGES = [
  { id: 'home', slug: '' },
  { id: 'education', slug: 'education' },
  { id: 'projects', slug: 'projects' },
  { id: 'activities', slug: 'activities' },
  { id: 'plans', slug: 'plans' },
  { id: 'contact', slug: 'contact' },
];

export const pageUrl = (lang, slug) => (slug ? `/${lang}/${slug}/` : `/${lang}/`);

/** The 18 main language pages. */
export const LANGUAGE_PAGES = LANGS.flatMap((lang) =>
  MAIN_PAGES.map((p) => ({ kind: 'page', lang, page: p.id, slug: p.slug, path: pageUrl(lang, p.slug) })),
);

/** Every one of the 23 pages as a URL a visitor can request (404 pages via unknown paths). */
export const ALL_PAGE_URLS = [
  { kind: 'root', lang: null, page: 'root', path: '/' },
  { kind: 'rootNotFound', lang: null, page: 'notFound', path: '/no-such-page' },
  ...LANGS.flatMap((lang) => [
    ...LANGUAGE_PAGES.filter((p) => p.lang === lang),
    { kind: 'notFound', lang, page: 'notFound', path: `/${lang}/no-such-page/` },
  ]),
];

/** The 23 files the build must write, with the language each one belongs to. */
export const EXPECTED_FILES = [
  { file: 'index.html', kind: 'root', lang: null, page: 'root' },
  { file: '404.html', kind: 'rootNotFound', lang: null, page: 'notFound' },
  ...LANGS.flatMap((lang) => [
    ...MAIN_PAGES.map((p) => ({
      file: p.slug ? `${lang}/${p.slug}/index.html` : `${lang}/index.html`,
      kind: 'page',
      lang,
      page: p.id,
      slug: p.slug,
      path: pageUrl(lang, p.slug),
    })),
    { file: `${lang}/404.html`, kind: 'notFound', lang, page: 'notFound', slug: '' },
  ]),
];

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** Language files and profile from a content directory (the real one by default). */
export function loadContent(dir = CONTENT_DIR) {
  const texts = Object.fromEntries(LANGS.map((lang) => [lang, readJson(path.join(dir, `${lang}.json`))]));
  const profile = readJson(path.join(dir, 'profile.json'));
  return { texts, profile };
}

/** Value of a dotted key, or undefined. */
export function get(tree, key) {
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), tree);
}

/** Replaces {name} placeholders that appear in params. */
export function fill(template, params) {
  return String(template).replace(/\{([a-zA-Z]+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

/** The public contact address (fact C-25) or null when the fact is not usable. */
export function contactAddress(profile) {
  const fact = profile.facts.find((f) => f.id === 'C-25');
  return fact?.values?.email || null;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

/**
 * Starts `node src/serve.mjs --dir <dir>` on a free local port.
 * Returns { baseUrl, port, stop() }; stop() ends the server process (the directory stays).
 */
export async function serveDir(dir) {
  const port = await freePort();
  const child = spawn(process.execPath, ['src/serve.mjs', '--dir', dir], {
    cwd: PROJECT_DIR,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`serve.mjs did not start: ${output}`)), 10_000);
      const onData = (chunk) => {
        output += chunk.toString();
        if (output.includes('Serving')) {
          clearTimeout(timer);
          resolve();
        }
      };
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`serve.mjs exited with ${code}: ${output}`));
      });
    });
  } catch (error) {
    if (child.exitCode === null) child.kill();
    throw error;
  }
  child.removeAllListeners('exit');
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    port,
    stop: async () => {
      if (child.exitCode === null) {
        const exited = new Promise((resolve) => child.once('exit', resolve));
        child.kill();
        await exited;
      }
    },
  };
}

/**
 * Profile the build uses with an override file: each fact listed in the override
 * replaces the fields of the real fact with the same id (written independently of
 * src/content.mjs, so a merge bug in the build cannot hide itself).
 */
export function profileWithOverride(profile, overrideFile) {
  const override = readJson(overrideFile);
  const byId = new Map(override.facts.map((fact) => [fact.id, fact]));
  return { ...profile, facts: profile.facts.map((fact) => (byId.has(fact.id) ? { ...fact, ...byId.get(fact.id) } : fact)) };
}

/**
 * Site under test.
 * - With BASE_URL set, that URL is tested (deployed site); expectations use the real profile.
 * - Otherwise a draft build is written to a fresh directory under .tmp/ (the real dist/ is
 *   not touched) and `node src/serve.mjs --dir` serves it on a free local port. By default
 *   the build uses the contact fixture (C-25 = contact@example.test), so the contact
 *   mechanism is tested apart from whether the student has supplied his real address;
 *   `profileOverride: null` builds from the real content only.
 * Returns { baseUrl, deployed, profile, profileOverride, stop() }; `profile` is the profile
 * the site was built from, for expectations.
 */
export async function startSite({ profileOverride = CONTACT_FIXTURE } = {}) {
  const realProfile = loadContent().profile;
  if (process.env.BASE_URL) {
    return {
      baseUrl: process.env.BASE_URL.replace(/\/+$/, ''),
      deployed: true,
      profile: realProfile,
      profileOverride: null,
      stop: async () => {},
    };
  }
  mkdirSync(TMP_DIR, { recursive: true });
  const outDir = mkdtempSync(path.join(TMP_DIR, profileOverride ? 'site-fixture-' : 'site-real-'));
  const args = ['src/build.mjs', '--out', outDir, ...(profileOverride ? ['--profile-override', profileOverride] : [])];
  const build = spawnSync(process.execPath, args, { cwd: PROJECT_DIR, encoding: 'utf8' });
  if (build.status !== 0) {
    removeDir(outDir);
    throw new Error(`node ${args.join(' ')} failed:\n${build.stdout}\n${build.stderr}`);
  }
  let server;
  try {
    server = await serveDir(outDir);
  } catch (error) {
    removeDir(outDir);
    throw error;
  }
  return {
    baseUrl: server.baseUrl,
    deployed: false,
    profile: profileOverride ? profileWithOverride(realProfile, profileOverride) : realProfile,
    profileOverride,
    stop: async () => {
      await server.stop();
      removeDir(outDir);
    },
  };
}
