// Generated pages (FR-14, FR-15, design sections 1, 4, 5, 7.2): metadata, switcher,
// navigation, skip link, no inline code, same-origin resources, links, size budgets.
// The draft build runs in a temporary copy of the project, so dist/ is not touched.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { links, scripts, section, tags, text } from '../helpers/html.mjs';
import { build, copyProject, listFiles, removeDir } from '../helpers/project.mjs';
import { ENDONYMS, EXPECTED_FILES, LANGS, MAIN_PAGES, fill, loadContent, pageUrl } from '../helpers/site.mjs';

const { texts, profile } = loadContent();
const ORIGIN = profile.site.origin || '';
const BUDGET = { html: 30 * 1024, css: 25 * 1024, js: 15 * 1024, images: 150 * 1024, total: 250 * 1024, requests: 12 };
const FOCUSABLE = new Set(['a', 'button', 'input', 'select', 'textarea', 'summary', 'iframe']);

let dir;
let dist;
let pages = [];

const paramsFor = (lang) => ({ owner: texts[lang].site.name, year: profile.site.lastUpdated.slice(0, 4) });
const languagePages = () => pages.filter((p) => p.lang);
const rootPages = () => pages.filter((p) => !p.lang);

/** Splits an internal URL into path and fragment; null for external or non-HTTP URLs. */
function internal(url) {
  let u = url;
  if (ORIGIN && u.startsWith(ORIGIN)) u = u.slice(ORIGIN.length) || '/';
  if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith('//')) return null;
  const hashAt = u.indexOf('#');
  const beforeHash = hashAt === -1 ? u : u.slice(0, hashAt);
  return { pathname: beforeHash.split('?')[0], hash: hashAt === -1 ? '' : decodeURIComponent(u.slice(hashAt + 1)) };
}

/** dist/ file served for a root-absolute path, or null. */
function fileFor(pathname) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  const full = path.join(dist, rel);
  if (pathname.endsWith('/')) return existsSync(path.join(full, 'index.html')) ? path.join(full, 'index.html') : null;
  if (existsSync(full) && statSync(full).isFile()) return full;
  if (existsSync(path.join(full, 'index.html'))) return path.join(full, 'index.html');
  return null;
}

before(() => {
  dir = copyProject('build');
  const result = build(dir);
  assert.equal(result.status, 0, `npm run build failed:\n${result.stdout}\n${result.stderr}`);
  dist = path.join(dir, 'dist');
  pages = EXPECTED_FILES.filter((p) => existsSync(path.join(dist, p.file))).map((p) => {
    const html = readFileSync(path.join(dist, p.file), 'utf8');
    return { ...p, html, tags: tags(html) };
  });
});

after(() => removeDir(dir));

describe('build output (FR-14, FR-15)', () => {
  test('FR-15 AC-19: the draft build writes exactly the 23 expected HTML pages', () => {
    const htmlFiles = listFiles(dist).filter((f) => f.endsWith('.html'));
    assert.equal(htmlFiles.length, 23, htmlFiles.join('\n'));
    assert.deepEqual(htmlFiles, EXPECTED_FILES.map((p) => p.file).sort());
  });

  test('AC-01 AC-22 NFR-09: <html lang> matches the language folder; root pages mark every block with lang', () => {
    for (const page of languagePages()) {
      const htmlTag = page.tags.find((t) => t.name === 'html');
      assert.equal(htmlTag?.attrs.lang, page.lang, page.file);
    }
    for (const page of rootPages()) {
      const htmlTag = page.tags.find((t) => t.name === 'html');
      assert.ok(LANGS.includes(htmlTag?.attrs.lang), `${page.file}: lang="${htmlTag?.attrs.lang}"`);
      const h1 = section(page.html, 'h1');
      for (const lang of LANGS) assert.match(h1 ?? '', new RegExp(`lang="${lang}"`), `${page.file}: h1 has no ${lang} block`);
    }
  });

  test('AC-22: <meta charset="utf-8"> is the first element in head and a viewport meta is present', () => {
    for (const page of pages) {
      const headIndex = page.tags.findIndex((t) => t.name === 'head');
      const first = page.tags[headIndex + 1];
      assert.equal(first?.name, 'meta', `${page.file}: first element in head is <${first?.name}>`);
      assert.equal(first.attrs.charset?.toLowerCase(), 'utf-8', page.file);
      const viewport = page.tags.find((t) => t.name === 'meta' && t.attrs.name === 'viewport');
      assert.match(viewport?.attrs.content ?? '', /width=device-width/, `${page.file}: viewport meta`);
    }
  });

  test('AC-22 FR-14: every <title> is unique and localized as "Page - Name"', () => {
    const titles = pages.map((p) => text(section(p.html, 'title') ?? ''));
    for (const [i, page] of pages.entries()) {
      let expected;
      if (page.lang) {
        const t = texts[page.lang];
        expected = `${fill(t.meta[page.page].title, paramsFor(page.lang))} - ${t.site.name}`;
      } else {
        expected = `${LANGS.map((l) => fill(texts[l].meta[page.page].title, paramsFor(l))).join(' / ')} - ${texts.en.site.name}`;
      }
      assert.equal(titles[i], expected, page.file);
    }
    const duplicates = titles.filter((t, i) => titles.indexOf(t) !== i);
    assert.deepEqual(duplicates, [], 'duplicate titles');
  });

  test('AC-22 FR-14: every page has a localized meta description', () => {
    for (const page of pages) {
      const meta = page.tags.find((t) => t.name === 'meta' && t.attrs.name === 'description');
      const content = meta?.attrs.content ?? '';
      const expected = page.lang
        ? fill(texts[page.lang].meta[page.page].description, paramsFor(page.lang))
        : LANGS.map((l) => fill(texts[l].meta[page.page].description, paramsFor(l))).join(' / ');
      assert.equal(content, expected, page.file);
      assert.ok(content.trim() && !/[{}]|TODO/.test(content), `${page.file}: "${content}"`);
    }
  });

  test('AC-22 FR-14: hreflang alternates link the same page in the other languages, plus x-default to /', () => {
    const strip = (href) => (ORIGIN && href.startsWith(ORIGIN) ? href.slice(ORIGIN.length) : href);
    for (const page of pages) {
      const alternates = Object.fromEntries(
        page.tags.filter((t) => t.name === 'link' && t.attrs.rel === 'alternate').map((t) => [t.attrs.hreflang, strip(t.attrs.href)]),
      );
      let expected;
      if (page.kind === 'page') expected = Object.fromEntries(LANGS.map((l) => [l, pageUrl(l, page.slug)]));
      else if (page.kind === 'root') expected = Object.fromEntries(LANGS.map((l) => [l, `/${l}/`]));
      else expected = Object.fromEntries(LANGS.filter((l) => l !== page.lang).map((l) => [l, `/${l}/404.html`]));
      expected['x-default'] = '/';
      // A language 404 page may also list itself (design 5.3 lists only the other two).
      if (page.kind === 'notFound' && alternates[page.lang] !== undefined) expected[page.lang] = `/${page.lang}/404.html`;
      assert.deepEqual(alternates, expected, page.file);
    }
  });

  test('NFR-03 FR-15: the draft banner is one named region landmark before the header and main (axe-core "region")', () => {
    for (const page of pages) {
      const banners = page.tags.filter((t) => /\bdraft-banner\b/.test(t.attrs.class ?? ''));
      assert.equal(banners.length, 1, `${page.file}: ${banners.length} draft banners`);
      const [banner] = banners;
      assert.equal(banner.name, 'section', `${page.file}: banner is <${banner.name}>, not a landmark`);
      const label = banner.attrs['aria-label'] ?? '';
      const expected = page.lang ? texts[page.lang].common.draftBannerLabel : LANGS.map((l) => texts[l].common.draftBannerLabel).join(' / ');
      assert.equal(label, expected, `${page.file}: accessible name of the banner region`);
      const firstLandmark = page.tags.find((t) => t.name === 'header' || t.name === 'main');
      assert.ok(banner.index < firstLandmark.index, `${page.file}: banner is not at the top`);
    }
  });

  test('AC-16: a skip link to #main is the first focusable element and <main id="main"> exists once', () => {
    for (const page of pages) {
      const bodyAt = page.tags.findIndex((t) => t.name === 'body');
      const first = page.tags
        .slice(bodyAt + 1)
        .find((t) => (FOCUSABLE.has(t.name) && (t.name !== 'a' || 'href' in t.attrs)) || (t.attrs.tabindex !== undefined && Number(t.attrs.tabindex) >= 0));
      assert.equal(first?.name, 'a', `${page.file}: first focusable is <${first?.name}>`);
      assert.equal(first.attrs.href, '#main', page.file);
      assert.match(first.attrs.class ?? '', /\bskip-link\b/, page.file);
      const mains = page.tags.filter((t) => t.name === 'main');
      assert.equal(mains.length, 1, `${page.file}: ${mains.length} <main> elements`);
      assert.equal(mains[0].attrs.id, 'main', page.file);
      const skipText = text(page.html.slice(first.index).match(/<a\b[^>]*>([\s\S]*?)<\/a>/)[1]);
      assert.ok(skipText.length > 0, `${page.file}: empty skip link`);
      if (page.lang) assert.equal(skipText, texts[page.lang].common.skipLink, page.file);
    }
  });

  test('AC-02 FR-02: the language switcher links the same page in kk, ru and en and marks the current language', () => {
    for (const page of languagePages()) {
      const nav = section(page.html, 'nav', 'class="lang-switcher"');
      assert.ok(nav, `${page.file}: no language switcher`);
      const items = links(nav);
      assert.deepEqual(items.map((l) => l.attrs.hreflang), LANGS, page.file);
      for (const link of items) {
        const code = link.attrs.hreflang;
        const target = page.kind === 'notFound' ? pageUrl(code, '') : pageUrl(code, page.slug);
        assert.equal(link.attrs.href, target, `${page.file}: ${code} link`);
        assert.equal(link.attrs.lang, code, `${page.file}: lang on ${code} link`);
        assert.equal(link.text, ENDONYMS[code], `${page.file}: ${code} label`);
        assert.equal(link.attrs['aria-current'], code === page.lang ? 'true' : undefined, `${page.file}: aria-current on ${code}`);
      }
    }
    for (const page of rootPages()) {
      const list = section(page.html, 'ul', 'class="chooser-list"');
      assert.ok(list, `${page.file}: no language chooser`);
      const items = links(list);
      assert.deepEqual(items.map((l) => l.attrs.href), ['/kk/', '/ru/', '/en/'], page.file);
      for (const link of items) {
        const code = link.attrs.hreflang;
        assert.equal(link.attrs.lang, code, page.file);
        assert.ok(link.text.startsWith(ENDONYMS[code]), `${page.file}: "${link.text}"`);
      }
    }
  });

  test('AC-01 FR-04: the main navigation lists the six pages in the page language (21 language pages)', () => {
    for (const page of languagePages()) {
      const nav = section(page.html, 'nav', 'id="site-nav"');
      assert.ok(nav, `${page.file}: no main navigation`);
      const items = links(nav);
      assert.deepEqual(items.map((l) => l.attrs.href), MAIN_PAGES.map((p) => pageUrl(page.lang, p.slug)), page.file);
      assert.deepEqual(items.map((l) => l.text), MAIN_PAGES.map((p) => texts[page.lang].nav[p.id]), page.file);
      const current = items.filter((l) => l.attrs['aria-current'] === 'page').map((l) => l.attrs.href);
      assert.deepEqual(current, page.kind === 'page' ? [pageUrl(page.lang, page.slug)] : [], `${page.file}: aria-current`);
    }
  });

  test('NFR-05 D-07: no inline script code, <style> element, style attribute or inline event handler', () => {
    for (const page of pages) {
      for (const script of scripts(page.html)) {
        assert.ok(script.attrs.src, `${page.file}: <script> without src`);
        assert.equal(script.body.trim(), '', `${page.file}: inline code in <script src="${script.attrs.src}">`);
      }
      assert.equal(page.tags.filter((t) => t.name === 'style').length, 0, `${page.file}: <style> element`);
      const styled = page.tags.filter((t) => 'style' in t.attrs).map((t) => `<${t.name}>`);
      assert.deepEqual(styled, [], `${page.file}: style attributes`);
      const handlers = page.tags.flatMap((t) => Object.keys(t.attrs).filter((a) => /^on/.test(a)).map((a) => `<${t.name} ${a}>`));
      assert.deepEqual(handlers, [], `${page.file}: inline event handlers`);
    }
  });

  test('NFR-04 CON-04: no resource is loaded from another origin (HTML and CSS)', () => {
    const LOADING_RELS = /\b(stylesheet|icon|preload|modulepreload|prefetch|manifest|apple-touch-icon|preconnect|dns-prefetch)\b/;
    const isForeign = (url) => internal(url) === null && !/^(data|blob):/i.test(url);
    for (const page of pages) {
      const foreign = [];
      for (const t of page.tags) {
        const urls = [];
        if (t.name === 'script' && t.attrs.src) urls.push(t.attrs.src);
        if (t.name === 'link' && LOADING_RELS.test(t.attrs.rel ?? '')) urls.push(t.attrs.href);
        if (['img', 'source', 'iframe', 'embed', 'video', 'audio', 'track', 'input'].includes(t.name)) {
          for (const a of ['src', 'poster']) if (t.attrs[a]) urls.push(t.attrs[a]);
          if (t.attrs.srcset) urls.push(...t.attrs.srcset.split(',').map((s) => s.trim().split(/\s+/)[0]));
        }
        if (t.name === 'object' && t.attrs.data) urls.push(t.attrs.data);
        foreign.push(...urls.filter(isForeign).map((u) => `<${t.name}> ${u}`));
      }
      assert.deepEqual(foreign, [], page.file);
    }
    for (const css of listFiles(dist).filter((f) => f.endsWith('.css'))) {
      const source = readFileSync(path.join(dist, css), 'utf8');
      const refs = [...source.matchAll(/url\(\s*['"]?([^'")]+)|@import\s+['"]([^'"]+)/g)].map((m) => m[1] ?? m[2]);
      assert.deepEqual(refs.filter(isForeign), [], `${css}: external url() or @import`);
      assert.doesNotMatch(source, /@font-face/, `${css}: web font`);
    }
  });

  test('NFR-03: every <img> has an alt attribute', () => {
    const missing = pages.flatMap((p) => p.tags.filter((t) => t.name === 'img' && !('alt' in t.attrs)).map((t) => `${p.file}: ${t.attrs.src}`));
    assert.deepEqual(missing, []);
  });

  test('AC-22 NFR-10: every internal href and src is root-absolute and resolves to a file in dist/', () => {
    const broken = [];
    for (const page of pages) {
      for (const t of page.tags) {
        for (const attr of ['href', 'src', 'action']) {
          const url = t.attrs[attr];
          if (!url || t.name === 'html') continue;
          const target = internal(url);
          if (!target) continue;
          let file = path.join(dist, page.file);
          if (target.pathname) {
            if (!target.pathname.startsWith('/')) {
              broken.push(`${page.file}: <${t.name} ${attr}="${url}"> is not root-absolute`);
              continue;
            }
            file = fileFor(target.pathname);
            if (!file) {
              broken.push(`${page.file}: <${t.name} ${attr}="${url}"> has no file in dist/`);
              continue;
            }
          }
          if (target.hash && file.endsWith('.html')) {
            const html = readFileSync(file, 'utf8');
            if (!html.includes(`id="${target.hash}"`)) broken.push(`${page.file}: <${t.name} ${attr}="${url}"> has no #${target.hash} target`);
          }
        }
      }
    }
    assert.deepEqual(broken, []);
  });

  test('NFR-06: per-page size budgets (HTML 30 KB, CSS 25 KB, JS 15 KB, images 150 KB, total 250 KB, 12 requests)', () => {
    const over = [];
    for (const page of pages) {
      const sizes = { html: Buffer.byteLength(page.html), css: 0, js: 0, images: 0 };
      let requests = 1;
      for (const t of page.tags) {
        let kind = null;
        let url = null;
        if (t.name === 'script' && t.attrs.src) [kind, url] = ['js', t.attrs.src];
        else if (t.name === 'link' && /\bstylesheet\b/.test(t.attrs.rel ?? '')) [kind, url] = ['css', t.attrs.href];
        else if (t.name === 'link' && /\bicon\b/.test(t.attrs.rel ?? '')) [kind, url] = ['images', t.attrs.href];
        else if (t.name === 'img' && t.attrs.src) [kind, url] = ['images', t.attrs.src];
        if (!kind) continue;
        const file = fileFor(internal(url).pathname);
        assert.ok(file, `${page.file}: ${url} missing`);
        sizes[kind] += statSync(file).size;
        requests += 1;
      }
      const total = sizes.html + sizes.css + sizes.js + sizes.images;
      for (const [key, value] of Object.entries({ ...sizes, total, requests })) {
        if (value > BUDGET[key]) over.push(`${page.file}: ${key} ${value} > ${BUDGET[key]}`);
      }
    }
    assert.deepEqual(over, []);
  });
});
