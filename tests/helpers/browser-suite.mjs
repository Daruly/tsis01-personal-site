// Shared setup for tests/browser/*.test.mjs: one site (local server or BASE_URL) and one
// headless browser (BROWSER=edge|chrome) per test file, plus page-level helpers.

import { after, before } from 'node:test';
import { Page, launchBrowser } from './cdp.mjs';
import { startSite } from './site.mjs';

/** Registers before/after hooks; the returned object is filled in by `before`. */
export function useBrowserSuite() {
  const suite = { baseUrl: null, browser: null, deployed: false };
  let site;
  before(async () => {
    site = await startSite();
    suite.baseUrl = site.baseUrl;
    suite.deployed = site.deployed;
    suite.origin = new URL(site.baseUrl).origin;
    suite.browser = await launchBrowser();
    suite.url = (pathname) => `${suite.baseUrl}${pathname}`;
    console.log(`# browser: ${suite.browser.product} (headless), site: ${suite.baseUrl}${suite.deployed ? ' (BASE_URL)' : ' (local dist/, draft build)'}`);
  });
  after(async () => {
    await suite.browser?.close();
    await site?.stop();
  });
  return suite;
}

/** Opens a page in a fresh browser context, runs `fn(page)` and always closes it. */
export async function withPage(suite, fn, options = {}) {
  const page = await Page.open(suite.browser, options);
  try {
    return await fn(page);
  } finally {
    await page.close();
  }
}

/**
 * Records and cancels every navigation of the page to a non-HTTP URL (mailto:) with the
 * Navigation API, so a test can read the composed URL without a mail program opening.
 * contact.js itself offers no hook: it assigns window.location.href directly.
 */
export async function trapExternalNavigation(page) {
  const installed = await page.evaluate(() => {
    if (!('navigation' in window)) return false;
    window.__trappedNavigations = [];
    navigation.addEventListener('navigate', (event) => {
      const url = event.destination.url;
      if (/^https?:/i.test(url)) return;
      window.__trappedNavigations.push({ url, cancelable: event.cancelable });
      if (event.cancelable) event.preventDefault();
    });
    return true;
  });
  if (!installed) throw new Error('Navigation API unavailable: cannot capture the mailto: URL safely');
}

export async function trappedNavigations(page) {
  return page.evaluate(() => window.__trappedNavigations ?? []);
}

/** Describes the focused element for assertion messages. */
export const describeActive = () => {
  const el = document.activeElement;
  if (!el) return 'nothing';
  const id = el.id ? `#${el.id}` : '';
  const cls = el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : '';
  return `<${el.tagName.toLowerCase()}${id}${cls}> ${el.getAttribute('href') ?? ''} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
};
