// Keyboard access and the mobile menu (AC-16, AC-17, FR-04, NFR-03, NFR-08).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { describeActive, useBrowserSuite, withPage } from '../helpers/browser-suite.mjs';
import { ALL_PAGE_URLS, LANGS, MAIN_PAGES, loadContent, pageUrl } from '../helpers/site.mjs';

const suite = useBrowserSuite();
const { texts } = loadContent();

/** Size, visibility and focus indicator of the focused element. */
const focusedState = () => {
  const el = document.activeElement;
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return {
    href: el.getAttribute('href'),
    skip: el.classList.contains('skip-link'),
    visible:
      r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth &&
      cs.visibility !== 'hidden' && Number(cs.opacity) > 0,
    outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2,
    current: el.getAttribute('aria-current'),
  };
};

describe('keyboard (AC-16)', () => {
  test('AC-16: on every page the first Tab focuses a visible skip link, and Enter moves focus to main', async () => {
    const problems = [];
    await withPage(suite, async (page) => {
      for (const entry of ALL_PAGE_URLS) {
        await page.goto(suite.url(entry.path));
        await page.press('Tab');
        let state;
        try {
          // A string expression is compiled by DevTools, not by page eval, so the CSP allows it.
          state = await page.waitForFunction(`(() => { const s = (${focusedState})(); return s.skip && s.visible ? s : null; })()`, [], 1500);
        } catch {
          problems.push(`${entry.path}: first Tab focused ${await page.evaluate(describeActive)} ${JSON.stringify(await page.evaluate(focusedState))}`);
          continue;
        }
        if (!state.outline) problems.push(`${entry.path}: skip link has no visible focus outline`);
        await page.press('Enter');
        try {
          await page.waitForFunction(() => document.activeElement?.id === 'main' && location.hash === '#main', [], 1500);
        } catch {
          problems.push(`${entry.path}: after Enter focus is on ${await page.evaluate(describeActive)}, hash "${await page.evaluate(() => location.hash)}"`);
        }
      }
    });
    assert.deepEqual(problems, []);
  });

  test('AC-16 NFR-03: Tab reaches the switcher and the six navigation links in order with a visible focus indicator', async () => {
    const problems = [];
    await withPage(suite, async (page) => {
      for (const [lang, slug] of [['kk', 'education'], ['ru', 'projects'], ['en', 'contact']]) {
        await page.goto(suite.url(pageUrl(lang, slug)));
        const expected = [
          '#main',
          ...LANGS.map((l) => pageUrl(l, slug)),
          pageUrl(lang, ''),
          ...MAIN_PAGES.map((p) => pageUrl(lang, p.slug)),
        ];
        const seen = [];
        for (let i = 0; i < expected.length; i += 1) {
          await page.press('Tab');
          seen.push(await page.evaluate(focusedState));
        }
        const where = pageUrl(lang, slug);
        assert.deepEqual(seen.map((s) => s.href), expected, `${where}: focus order`);
        seen.forEach((s, i) => {
          if (!s.visible) problems.push(`${where}: Tab ${i + 1} (${s.href}) is not visible`);
          if (!s.outline) problems.push(`${where}: Tab ${i + 1} (${s.href}) has no visible focus outline`);
        });
        const current = seen.filter((s) => s.current === 'page').map((s) => s.href);
        assert.deepEqual(current, [where], `${where}: aria-current="page"`);
      }
    });
    assert.deepEqual(problems, []);
  });
});

/** Header state at the current viewport. */
const headerState = () => {
  const box = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, shown: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' };
  };
  const button = document.querySelector('.menu-button');
  return {
    expanded: button?.getAttribute('aria-expanded'),
    controls: button?.getAttribute('aria-controls'),
    button: button ? box(button) : null,
    label: button?.querySelector('.menu-button-label')?.textContent.trim(),
    links: [...document.querySelectorAll('#site-nav a')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim(), ...box(a) })),
    switcher: [...document.querySelectorAll('.lang-switcher a')].map((a) => ({ href: a.getAttribute('href'), ...box(a) })),
    scroll: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth },
    focus: document.activeElement?.className ?? '',
  };
};

describe('mobile menu at 360 px (AC-17)', () => {
  for (const [lang, slug] of [['kk', ''], ['ru', 'projects'], ['en', 'contact']]) {
    const where = pageUrl(lang, slug);
    test(`AC-17 FR-04: on ${where} the menu button toggles aria-expanded and shows six links of at least 24x24 px`, async () => {
      await withPage(suite, async (page) => {
        await page.setViewport(360, 740, { mobile: true });
        await page.goto(suite.url(where));
        await page.settle();
        const t = texts[lang];
        const closed = await page.evaluate(headerState);
        assert.equal(closed.expanded, 'false', 'collapsed on load');
        assert.equal(closed.controls, 'site-nav');
        assert.ok(closed.button?.shown, 'menu button visible');
        assert.equal(closed.label, t.nav.menuOpen);
        assert.deepEqual(closed.links.filter((l) => l.shown).map((l) => l.href), [], 'links hidden while collapsed');

        await page.click('.menu-button');
        await page.waitForFunction(() => document.querySelector('.menu-button').getAttribute('aria-expanded') === 'true');
        await page.settle();
        const open = await page.evaluate(headerState);
        assert.equal(open.label, t.nav.menuClose);
        assert.deepEqual(open.links.filter((l) => l.shown).map((l) => l.text), MAIN_PAGES.map((p) => t.nav[p.id]), 'six visible links');
        const small = [
          ...open.links.map((l) => ({ what: `nav ${l.href}`, ...l })),
          ...open.switcher.map((l) => ({ what: `switcher ${l.href}`, ...l })),
          { what: 'menu button', ...open.button },
        ].filter((l) => l.w < 24 || l.h < 24);
        assert.deepEqual(small.map((l) => `${l.what} ${l.w}x${l.h}`), [], 'targets smaller than 24x24 px');
        assert.ok(open.scroll.scrollWidth <= open.scroll.clientWidth, `horizontal scroll ${JSON.stringify(open.scroll)}`);

        await page.click('.menu-button');
        await page.waitForFunction(() => document.querySelector('.menu-button').getAttribute('aria-expanded') === 'false');
        assert.deepEqual((await page.evaluate(headerState)).links.filter((l) => l.shown), [], 'second click collapses');

        await page.click('.menu-button');
        await page.waitForFunction(() => document.querySelector('.menu-button').getAttribute('aria-expanded') === 'true');
        await page.press('Escape');
        await page.waitForFunction(() => document.querySelector('.menu-button').getAttribute('aria-expanded') === 'false');
        assert.match((await page.evaluate(headerState)).focus, /menu-button/, 'Escape returns focus to the button');
      });
    });
  }

  test('FR-04 NFR-08: without JavaScript at 360 px the six links stay visible and the menu button stays hidden', async () => {
    await withPage(
      suite,
      async (page) => {
        await page.setViewport(360, 740, { mobile: true });
        for (const lang of LANGS) {
          await page.goto(suite.url(pageUrl(lang, '')));
          const state = await page.evaluate(headerState);
          assert.equal(state.button?.shown, false, `${lang}: menu button shown without JavaScript`);
          assert.equal(state.links.filter((l) => l.shown).length, 6, `${lang}: visible links`);
          assert.ok(state.scroll.scrollWidth <= state.scroll.clientWidth, `${lang}: horizontal scroll ${JSON.stringify(state.scroll)}`);
        }
      },
      { javascript: false },
    );
  });
});
