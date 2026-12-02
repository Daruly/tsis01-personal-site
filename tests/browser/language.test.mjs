// Root chooser, remembered language, switcher, privacy link and 404 pages in a real
// browser (AC-01, AC-02, AC-03, AC-12, AC-14, AC-15; FR-01 to FR-03, FR-12, FR-13).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { useBrowserSuite, withPage } from '../helpers/browser-suite.mjs';
import { ALL_PAGE_URLS, ENDONYMS, LANGS, MAIN_PAGES, fill, loadContent } from '../helpers/site.mjs';

const suite = useBrowserSuite();
const { texts } = loadContent();
const pathname = (page) => page.evaluate(() => location.pathname);

/** Visible header and page texts that AC-01 expects in the page language. */
const headerTexts = () => ({
  lang: document.documentElement.lang,
  title: document.title,
  skip: document.querySelector('.skip-link')?.textContent.trim(),
  nav: [...document.querySelectorAll('#site-nav a')].map((a) => a.textContent.trim()),
  menuLabel: document.querySelector('.menu-button-label')?.textContent.trim(),
  menuButtonHidden: document.querySelector('.menu-button')?.hidden,
  current: document.querySelector('.lang-switcher a[aria-current="true"]')?.dataset.lang,
  storage: localStorage.getItem('preferredLang'),
});

describe('language choice (AC-01, AC-02, AC-03)', () => {
  test('AC-01 FR-01: without a stored choice / shows the chooser, and "Қазақша" opens /kk/ in Kazakh', async () => {
    await withPage(suite, async (page) => {
      await page.goto(suite.url('/'));
      assert.equal(await pathname(page), '/', 'root page forwarded without a stored choice');
      const chooser = await page.evaluate(() =>
        [...document.querySelectorAll('main a[data-lang]')].map((a) => ({ text: a.querySelector('.chooser-lang')?.textContent.trim() ?? a.textContent.trim(), href: a.getAttribute('href'), lang: a.lang, hreflang: a.hreflang })),
      );
      assert.deepEqual(chooser, LANGS.map((l) => ({ text: ENDONYMS[l], href: `/${l}/`, lang: l, hreflang: l })));

      await page.clickAndWaitForLoad('main a[data-lang="kk"]');
      assert.equal(await pathname(page), '/kk/');
      const kk = texts.kk;
      const seen = await page.evaluate(headerTexts);
      assert.equal(seen.lang, 'kk');
      assert.equal(seen.title, `${kk.meta.home.title} - ${kk.site.name}`);
      assert.equal(seen.skip, kk.common.skipLink);
      assert.deepEqual(seen.nav, MAIN_PAGES.map((p) => kk.nav[p.id]));
      assert.equal(seen.menuLabel, kk.nav.menuOpen);
      assert.equal(seen.current, 'kk');
      assert.equal(seen.storage, 'kk', 'FR-03: the explicit choice is stored');
    });
  });

  test('AC-02 FR-02: on /ru/projects/ the switcher link "English" opens /en/projects/ marked as current', async () => {
    await withPage(suite, async (page) => {
      await page.goto(suite.url('/ru/projects/'));
      await page.clickAndWaitForLoad('.lang-switcher a[data-lang="en"]');
      assert.equal(await pathname(page), '/en/projects/');
      const seen = await page.evaluate(headerTexts);
      assert.equal(seen.lang, 'en');
      assert.equal(seen.current, 'en');
      assert.deepEqual(seen.nav, MAIN_PAGES.map((p) => texts.en.nav[p.id]));
      assert.equal(await page.evaluate(() => document.querySelector('#site-nav a[aria-current="page"]')?.getAttribute('href')), '/en/projects/');
    });
  });

  test('AC-03 FR-03: a remembered language forwards / to its home page; an invalid value is removed and the chooser shown', async () => {
    await withPage(suite, async (page) => {
      await page.goto(suite.url('/'));
      await page.clickAndWaitForLoad('main a[data-lang="ru"]');
      assert.equal(await page.evaluate(() => localStorage.getItem('preferredLang')), 'ru');

      await page.goto(suite.url('/'));
      await page.waitForFunction(() => location.pathname === '/ru/' && document.readyState === 'complete');
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'ru');

      await page.evaluate(() => localStorage.setItem('preferredLang', 'de'));
      await page.goto(suite.url('/'));
      assert.equal(await pathname(page), '/', 'invalid stored value must not forward');
      assert.equal(await page.evaluate(() => localStorage.getItem('preferredLang')), null, 'invalid value removed');
      assert.equal(await page.evaluate(() => document.querySelectorAll('main a[data-lang]').length), 3, 'chooser shown');
    });
  });

  test('AC-03 FR-03 NFR-04: opening language URLs directly stores nothing', async () => {
    await withPage(suite, async (page) => {
      for (const path of ['/en/', '/kk/projects/', '/ru/contact/']) await page.goto(suite.url(path));
      assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
      await page.goto(suite.url('/'));
      assert.equal(await pathname(page), '/');
    });
  });
});

/** Opens the privacy link `selector` and checks the statement in `lang`. */
async function checkPrivacyLink(page, selector, lang) {
  const target = `/${lang}/contact/`;
  const href = await page.evaluate((sel) => document.querySelector(sel)?.getAttribute('href'), [selector]);
  assert.equal(href, `${target}#privacy`, `privacy link ${selector}`);
  if ((await pathname(page)) === target) {
    await page.click(selector);
    await page.waitForFunction(() => location.hash === '#privacy');
  } else {
    await page.clickAndWaitForLoad(selector);
  }
  const t = texts[lang];
  const owner = t.site.name;
  const seen = await page.waitForFunction(() => {
    const section = document.getElementById('privacy');
    if (!section) return { missing: true };
    const r = section.getBoundingClientRect();
    if (r.top < -1 || r.top > innerHeight) return null; // still scrolling into view
    return {
      path: location.pathname,
      hash: location.hash,
      lang: document.documentElement.lang,
      heading: section.querySelector('h2')?.textContent.trim(),
      items: [...section.querySelectorAll('li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
      hostLink: !!section.querySelector('a[href^="https://www.infinityfree.com/"]'),
      text: section.textContent.replace(/\s+/g, ' '),
    };
  });
  assert.ok(!seen.missing, `no #privacy section on ${target}`);
  assert.equal(seen.path, target);
  assert.equal(seen.hash, '#privacy');
  assert.equal(seen.lang, lang);
  assert.equal(seen.heading, t.privacy.heading);
  assert.deepEqual(seen.items, t.privacy.items.map((item) => fill(item, { owner }).replace(/\s+/g, ' ').trim()));
  assert.match(seen.text, /InfinityFree/, 'names the hosting provider');
  assert.ok(seen.hostLink, 'links the host privacy policy');
}

describe('privacy link (AC-12)', () => {
  for (const lang of LANGS) {
    test(`AC-12 FR-12: the footer privacy link opens the statement in ${lang} from every ${lang} page`, async () => {
      await withPage(suite, async (page) => {
        for (const entry of ALL_PAGE_URLS.filter((p) => p.lang === lang)) {
          await page.goto(suite.url(entry.path));
          await checkPrivacyLink(page, 'footer a[href$="#privacy"]', lang);
        }
      });
    });
  }

  test('AC-12 FR-12: the root pages offer a privacy link per language that opens the statement in that language', async () => {
    await withPage(suite, async (page) => {
      for (const entry of ALL_PAGE_URLS.filter((p) => !p.lang)) {
        for (const lang of LANGS) {
          await page.goto(suite.url(entry.path));
          assert.equal(await page.evaluate((l) => document.querySelector(`footer a[hreflang="${l}"]`)?.lang, [lang]), lang);
          await checkPrivacyLink(page, `footer a[hreflang="${lang}"]`, lang);
        }
      }
    });
  });
});

describe('404 pages (AC-14, AC-15)', () => {
  for (const lang of LANGS) {
    test(`AC-14 FR-13: /${lang}/no-such-page/ returns 404 with the ${lang} 404 page, home link, navigation and switcher`, async () => {
      await withPage(suite, async (page) => {
        for (const path of [`/${lang}/no-such-page/`, `/${lang}/no-such-page`, `/${lang}/a/b/c.html`]) {
          const { status } = await page.goto(suite.url(path));
          assert.equal(status, 404, `${path} status`);
          const t = texts[lang];
          const seen = await page.evaluate(() => ({
            lang: document.documentElement.lang,
            h1: document.querySelector('h1')?.textContent.trim(),
            home: [...document.querySelectorAll('main a')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() })),
            nav: [...document.querySelectorAll('#site-nav a')].map((a) => a.getAttribute('href')),
            switcher: [...document.querySelectorAll('.lang-switcher a')].map((a) => a.getAttribute('href')),
          }));
          assert.equal(seen.lang, lang, path);
          assert.equal(seen.h1, t.errors.notFound.heading, path);
          assert.ok(seen.home.some((a) => a.href === `/${lang}/` && a.text === t.errors.notFound.homeLink), `${path}: link to /${lang}/`);
          assert.deepEqual(seen.nav, MAIN_PAGES.map((p) => (p.slug ? `/${lang}/${p.slug}/` : `/${lang}/`)), `${path}: navigation`);
          assert.deepEqual(seen.switcher, ['/kk/', '/ru/', '/en/'], `${path}: switcher`);
        }
      });
    });
  }

  test('AC-15 FR-13: /no-such-page returns 404 with links to /kk/, /ru/ and /en/, each labelled in its own language', async () => {
    await withPage(suite, async (page) => {
      for (const path of ['/no-such-page', '/no-such-page/', '/xx/yy/']) {
        const { status } = await page.goto(suite.url(path));
        assert.equal(status, 404, `${path} status`);
        const links = await page.evaluate(() =>
          [...document.querySelectorAll('main a[hreflang]')].map((a) => ({ href: a.getAttribute('href'), lang: a.lang, text: a.textContent.trim() })),
        );
        assert.deepEqual(links.map((l) => l.href), ['/kk/', '/ru/', '/en/'], path);
        for (const link of links) {
          const lang = link.href.slice(1, 3);
          assert.equal(link.lang, lang, `${path}: lang on ${link.href}`);
          assert.ok(link.text.startsWith(ENDONYMS[lang]), `${path}: label "${link.text}"`);
        }
        const h1 = await page.evaluate(() => [...document.querySelectorAll('h1 [lang]')].map((s) => s.lang));
        assert.deepEqual(h1, LANGS, `${path}: heading in kk, ru, en`);
      }
    });
  });
});
