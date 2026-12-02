// Static site structure: languages, page types, slugs and the 23-route table (design section 1).

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT_DIR = path.join(ROOT_DIR, 'content');
export const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');

/** Language order used everywhere (switcher, root chooser, trilingual pages). */
export const LANGS = ['kk', 'ru', 'en'];

/** The six main pages in navigation order. Slugs are English in every language (D-02). */
export const PAGES = [
  { id: 'home', slug: '' },
  { id: 'education', slug: 'education' },
  { id: 'projects', slug: 'projects' },
  { id: 'activities', slug: 'activities' },
  { id: 'plans', slug: 'plans' },
  { id: 'contact', slug: 'contact' },
];

/** Pages that must show at least one fact-backed block in a release build (gate rule 5). */
export const CONTENT_PAGES = new Set(PAGES.map((p) => p.id));

/** localStorage key and the request paths that the scripts rely on. */
export const STORAGE_KEY = 'preferredLang';

/**
 * Every generated page. `file` is relative to dist/, `path` is the public URL
 * (404 pages are served at any unknown path, so their `path` is the document itself).
 */
export function routes() {
  const list = [
    { kind: 'root', page: 'root', lang: null, file: 'index.html', path: '/' },
    { kind: 'rootNotFound', page: 'notFound', lang: null, file: '404.html', path: '/404.html' },
  ];
  for (const lang of LANGS) {
    for (const page of PAGES) {
      const file = page.slug ? `${lang}/${page.slug}/index.html` : `${lang}/index.html`;
      const urlPath = page.slug ? `/${lang}/${page.slug}/` : `/${lang}/`;
      list.push({ kind: 'page', page: page.id, slug: page.slug, lang, file, path: urlPath });
    }
    list.push({ kind: 'notFound', page: 'notFound', lang, file: `${lang}/404.html`, path: `/${lang}/404.html` });
  }
  return list;
}

/** Shipped assets. Icons other than the favicon are inlined into the HTML, not copied. */
export const ASSET_FILES = {
  css: 'css/site.css',
  boot: 'js/boot.js',
  root: 'js/root.js',
  site: 'js/site.js',
  contact: 'js/contact.js',
  favicon: 'icons/favicon.svg',
};

export const INLINE_ICONS = ['menu', 'close', 'external', 'mail'];

/** Per-page budgets from NFR-06, in bytes (uncompressed). */
export const BUDGET = {
  html: 30 * 1024,
  css: 25 * 1024,
  js: 15 * 1024,
  images: 150 * 1024,
  total: 250 * 1024,
  requests: 12,
};
