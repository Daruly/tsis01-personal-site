// No horizontal scrolling from 320 to 1920 CSS px on every page (NFR-01, AC-17).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { useBrowserSuite, withPage } from '../helpers/browser-suite.mjs';
import { ALL_PAGE_URLS } from '../helpers/site.mjs';

const suite = useBrowserSuite();
const WIDTHS = [320, 375, 768, 1280, 1920];

/** Document overflow plus the elements that stick out on the right. */
const overflow = () => {
  const root = document.documentElement;
  const limit = root.clientWidth;
  const offenders = [];
  if (root.scrollWidth > limit) {
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > limit + 0.5) {
        const id = el.id ? `#${el.id}` : '';
        const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : '';
        offenders.push(`${el.tagName.toLowerCase()}${id}${cls} right=${Math.round(r.right)}`);
      }
    }
  }
  return { scrollWidth: root.scrollWidth, clientWidth: limit, bodyScrollWidth: document.body.scrollWidth, offenders: offenders.slice(0, 4) };
};

describe('responsive layout (NFR-01)', () => {
  for (const width of WIDTHS) {
    test(`NFR-01: no horizontal scrolling at ${width} px on all 23 pages`, async () => {
      const problems = [];
      await withPage(suite, async (page) => {
        await page.setViewport(width, width < 768 ? 740 : 900, { mobile: width < 768 });
        for (const entry of ALL_PAGE_URLS) {
          await page.goto(suite.url(entry.path));
          await page.settle();
          const seen = await page.evaluate(overflow);
          if (seen.scrollWidth > seen.clientWidth || seen.bodyScrollWidth > seen.clientWidth) {
            problems.push(`${entry.path} @${width}px: scrollWidth ${seen.scrollWidth} > clientWidth ${seen.clientWidth}; ${seen.offenders.join(', ')}`);
          }
        }
      });
      assert.deepEqual(problems, []);
    });
  }
});
