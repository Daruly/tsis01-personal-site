// Shared setup for tests/browser/*.test.mjs: one site (local server or BASE_URL) and one
// headless browser (BROWSER=edge|chrome) per test file, plus page-level helpers.

import path from 'node:path';
import { after, before } from 'node:test';
import { Page, launchBrowser } from './cdp.mjs';
import { PROJECT_DIR } from './paths.mjs';
import { startSite } from './site.mjs';

/**
 * Registers before/after hooks; the returned object is filled in by `before`.
 * `options` go to startSite(): by default the local site is a draft build with the
 * contact fixture; `{ profileOverride: null }` builds from the real content only.
 * `suite.profile` is the profile the site under test was built from.
 */
export function useBrowserSuite(options = {}) {
  const suite = { baseUrl: null, browser: null, deployed: false, profile: null };
  let site;
  before(async () => {
    site = await startSite(options);
    suite.baseUrl = site.baseUrl;
    suite.deployed = site.deployed;
    suite.profile = site.profile;
    suite.origin = new URL(site.baseUrl).origin;
    suite.browser = await launchBrowser();
    suite.url = (pathname) => `${suite.baseUrl}${pathname}`;
    const source = site.deployed
      ? 'BASE_URL'
      : `local draft build in .tmp/, ${site.profileOverride ? `profile override ${path.relative(PROJECT_DIR, site.profileOverride).split(path.sep).join('/')}` : 'real content only'}`;
    console.log(`# browser: ${suite.browser.product} (headless), site: ${suite.baseUrl} (${source})`);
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

/** CDP resource types of the requests a form could cause: navigation, XHR, fetch and beacons. */
const FORM_REQUEST_TYPES = new Set(['Document', 'XHR', 'Fetch', 'Ping']);

/**
 * Requests that "no request was sent" assertions count (review MNT-02): Document, XHR,
 * Fetch and Ping requests, plus any request that is not a GET. Lazy subresource loads such
 * as a late favicon or stylesheet fetch are left out, because the page, not the form, makes
 * them. Returns "METHOD Type URL" strings for readable assertion messages.
 */
export function formRequests(requests) {
  return requests.filter((r) => FORM_REQUEST_TYPES.has(r.type) || r.method !== 'GET').map((r) => `${r.method} ${r.type} ${r.url}`);
}

/** The contact form's documented testability hook (assets/js/contact.js, design 7.3). */
export const MAILTO_EVENT = 'contact:mailto';

/**
 * Listens to the contact form's cancellable `contact:mailto` event: records the composed
 * URL and cancels the event, so no mail program opens and the page shows exactly what a
 * visitor sees. As a safety net, any navigation to a non-HTTP URL that bypasses the hook is
 * recorded and cancelled too (Navigation API, where available); tests assert that this list
 * stays empty.
 */
export async function captureMailto(page) {
  await page.evaluate((eventName) => {
    window.__mailtoEvents = [];
    window.__bypassedNavigations = [];
    document.addEventListener(eventName, (event) => {
      window.__mailtoEvents.push({ url: event.detail?.url ?? null, cancelable: event.cancelable, target: event.target?.id ?? null });
      event.preventDefault();
    });
    if ('navigation' in window) {
      navigation.addEventListener('navigate', (event) => {
        const url = event.destination.url;
        if (/^https?:/i.test(url)) return;
        window.__bypassedNavigations.push(url);
        if (event.cancelable) event.preventDefault();
      });
    }
    return true;
  }, [MAILTO_EVENT]);
}

/** { events: [{ url, cancelable, target }], bypassed: [url] } recorded by captureMailto(). */
export async function capturedMailto(page) {
  return page.evaluate(() => ({ events: window.__mailtoEvents ?? [], bypassed: window.__bypassedNavigations ?? [] }));
}

/** Describes the focused element for assertion messages. */
export const describeActive = () => {
  const el = document.activeElement;
  if (!el) return 'nothing';
  const id = el.id ? `#${el.id}` : '';
  const cls = el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : '';
  return `<${el.tagName.toLowerCase()}${id}${cls}> ${el.getAttribute('href') ?? ''} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
};
