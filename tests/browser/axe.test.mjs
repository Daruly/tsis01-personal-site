// axe-core on every page in kk, ru and en, light and dark scheme (NFR-03). Fails on
// "serious" or "critical" violations and on the "region" rule; prints the rule id of every
// violation found.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { useBrowserSuite, withPage } from '../helpers/browser-suite.mjs';
import { PROJECT_DIR } from '../helpers/paths.mjs';
import { ALL_PAGE_URLS, LANGS } from '../helpers/site.mjs';

const suite = useBrowserSuite();
const AXE_SOURCE = readFileSync(path.join(PROJECT_DIR, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const BLOCKING = new Set(['serious', 'critical']);
// Moderate rules that were fixed and must not come back: `region` (all content inside
// landmarks; the draft banner is a named region since iteration 1b).
const BLOCKING_RULES = new Set(['region']);

async function runAxe(page) {
  const loaded = await page.evaluate(`${AXE_SOURCE}\n;typeof window.axe === 'object'`);
  assert.ok(loaded, 'axe-core did not load');
  return page.evaluate(async () => {
    const result = await window.axe.run(document, { resultTypes: ['violations'] });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      count: v.nodes.length,
      targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
    }));
  });
}

/** Runs axe on each path and returns the blocking violations; logs every violation. */
async function audit(t, page, paths, prepare = async () => {}) {
  const blocking = [];
  for (const p of paths) {
    await page.goto(suite.url(p));
    await prepare(page);
    await page.settle();
    for (const v of await runAxe(page)) {
      t.diagnostic(`${p}: ${v.id} (${v.impact}) x${v.count}: ${v.targets.join(' | ')}`);
      if (BLOCKING.has(v.impact) || BLOCKING_RULES.has(v.id)) blocking.push(`${p}: ${v.id} (${v.impact}) x${v.count}`);
    }
  }
  return blocking;
}

const GROUPS = [
  ...LANGS.map((lang) => ({ name: lang, paths: ALL_PAGE_URLS.filter((p) => p.lang === lang).map((p) => p.path) })),
  { name: 'trilingual root', paths: ALL_PAGE_URLS.filter((p) => !p.lang).map((p) => p.path) },
];

describe('accessibility with axe-core (NFR-03)', () => {
  for (const scheme of ['light', 'dark']) {
    for (const group of GROUPS) {
      test(`NFR-03: axe-core finds no serious or critical violation and no "region" violation on the ${group.name} pages (${scheme} scheme)`, async (t) => {
        await withPage(suite, async (page) => {
          await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
          const blocking = await audit(t, page, group.paths);
          assert.deepEqual(blocking, []);
        });
      });
    }
  }

  test('NFR-03 AC-09: axe-core finds no serious or critical violation and no "region" violation on the contact form showing errors (kk, ru, en)', async (t) => {
    await withPage(suite, async (page) => {
      const showErrors = async (p) => {
        await p.waitForFunction(() => document.getElementById('contact-form')?.hidden === false);
        await p.click('#contact-form button[type="submit"]');
        await p.waitForFunction(() => document.getElementById('cf-status')?.textContent.trim() !== '');
      };
      const blocking = await audit(t, page, LANGS.map((l) => `/${l}/contact/`), showErrors);
      assert.deepEqual(blocking, []);
    });
  });
});
