// Site map and content expectations shared by the tests (design section 1), plus the
// local server for the browser tests. The page list is written out here on purpose,
// independent of src/config.mjs, so a routing bug in the build cannot hide itself.

import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { CONTENT_DIR, PROJECT_DIR } from './paths.mjs';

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
 * Site under test. With BASE_URL set, that URL is tested (deployed site); otherwise
 * dist/ is rebuilt with `npm run build` (draft) unless SKIP_BUILD=1, and
 * `node src/serve.mjs` serves it on a free local port.
 */
export async function startSite() {
  if (process.env.BASE_URL) {
    return { baseUrl: process.env.BASE_URL.replace(/\/+$/, ''), deployed: true, stop: async () => {} };
  }
  if (process.env.SKIP_BUILD !== '1') {
    const build = spawnSync(process.execPath, ['src/build.mjs'], { cwd: PROJECT_DIR, encoding: 'utf8' });
    if (build.status !== 0) throw new Error(`npm run build failed:\n${build.stdout}\n${build.stderr}`);
  }
  const port = await freePort();
  const child = spawn(process.execPath, ['src/serve.mjs'], {
    cwd: PROJECT_DIR,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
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
  child.removeAllListeners('exit');
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    deployed: false,
    stop: async () => {
      if (child.exitCode === null) {
        const exited = new Promise((resolve) => child.once('exit', resolve));
        child.kill();
        await exited;
      }
    },
  };
}
