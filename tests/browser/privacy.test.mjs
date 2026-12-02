// Cookies, storage and third-party requests during a full visit (AC-13, NFR-04, CON-04):
// fresh profile, every page, a language switch and the contact form.

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { Page } from '../helpers/cdp.mjs';
import { captureMailto, capturedMailto, formRequests, useBrowserSuite } from '../helpers/browser-suite.mjs';
import { ALL_PAGE_URLS } from '../helpers/site.mjs';

const suite = useBrowserSuite();
let page;
const visit = { documentCookies: [], storage: null, mailto: { events: [], bypassed: [] }, cookies: [], requests: [], setCookies: [] };

// InfinityFree's security system may set its own "__test" cookie on the deployed site
// (design open point 6, privacy statement item 5); it is reported, not counted as the site's.
const HOST_COOKIES = new Set(['__test']);
const siteCookie = (name) => !(suite.deployed && HOST_COOKIES.has(name));

describe('privacy during a full visit (AC-13, NFR-04)', () => {
  before(async () => {
    page = await Page.open(suite.browser);
    const recordCookie = async (where) => visit.documentCookies.push({ where, cookie: await page.evaluate(() => document.cookie) });

    await page.goto(suite.url('/'));
    await page.clickAndWaitForLoad('main a[data-lang="ru"]');
    await recordCookie('/ -> /ru/');
    for (const entry of ALL_PAGE_URLS) {
      await page.goto(suite.url(entry.path));
      await recordCookie(entry.path);
    }
    await page.goto(suite.url('/ru/projects/'));
    await page.clickAndWaitForLoad('.lang-switcher a[data-lang="en"]');
    await recordCookie('/ru/projects/ -> /en/projects/');

    await page.goto(suite.url('/en/contact/'));
    await page.waitForFunction(() => document.getElementById('contact-form')?.hidden === false);
    await captureMailto(page);
    const requestsBeforeForm = page.requests.length;
    await page.click('#contact-form button[type="submit"]');
    await page.click('#cf-name');
    await page.type('Privacy Test');
    await page.click('label[for="cf-topic-other"]');
    await page.click('#cf-message');
    await page.type('Checking what the site stores.');
    await page.click('#contact-form button[type="submit"]');
    await page.waitForFunction(() => window.__mailtoEvents?.length > 0, [], 5000);
    visit.mailto = await capturedMailto(page);
    visit.formRequests = formRequests(page.requests.slice(requestsBeforeForm));
    await recordCookie('/en/contact/ after the form');

    visit.storage = await page.evaluate(() => ({
      local: Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])),
      session: Object.keys(sessionStorage),
    }));
    visit.cookies = await page.cookies();
    visit.requests = [...page.requests];
    visit.setCookies = [...page.setCookies];
  });

  after(async () => {
    await page?.close();
  });

  test('AC-13 NFR-04: no page or script sets a cookie', (t) => {
    for (const c of visit.cookies.filter((c) => !siteCookie(c.name))) t.diagnostic(`host cookie (not the site's): ${c.name} on ${c.domain}`);
    assert.deepEqual(visit.documentCookies.filter((d) => d.cookie !== '' && d.cookie.split('; ').some((kv) => siteCookie(kv.split('=')[0]))), []);
    assert.deepEqual(visit.cookies.filter((c) => siteCookie(c.name)).map((c) => `${c.name}@${c.domain}`), []);
    assert.deepEqual(visit.setCookies.filter((h) => siteCookie(String(h.value).split('=')[0])), [], 'Set-Cookie response headers');
  });

  test('AC-13 NFR-04 CON-04: every request goes to the site itself (no other origin)', () => {
    assert.ok(visit.requests.length > ALL_PAGE_URLS.length, `only ${visit.requests.length} requests recorded`);
    const foreign = visit.requests
      .filter((r) => !/^(data|blob):/.test(r.url))
      .filter((r) => {
        try {
          return new URL(r.url).origin !== suite.origin;
        } catch {
          return true;
        }
      })
      .map((r) => `${r.type} ${r.url}`);
    assert.deepEqual(foreign, []);
  });

  test('AC-13 NFR-04 FR-03: localStorage holds at most one key, preferredLang, with kk, ru or en; sessionStorage is empty', () => {
    const keys = Object.keys(visit.storage.local);
    assert.ok(keys.length <= 1, `localStorage keys: ${keys.join(', ')}`);
    if (keys.length) {
      assert.deepEqual(keys, ['preferredLang']);
      assert.ok(['kk', 'ru', 'en'].includes(visit.storage.local.preferredLang), visit.storage.local.preferredLang);
    }
    assert.equal(visit.storage.local.preferredLang, 'en', 'the last explicit choice (switch to English) is remembered');
    assert.deepEqual(visit.storage.session, []);
  });

  test('AC-10 AC-13: the contact form composed a mailto: URL and sent nothing to the server', () => {
    assert.equal(visit.mailto.events.length, 1, JSON.stringify(visit.mailto));
    assert.match(visit.mailto.events[0].url, /^mailto:/);
    assert.deepEqual(visit.mailto.bypassed, [], 'no navigation bypassed the contact:mailto hook');
    assert.deepEqual(visit.formRequests, [], 'requests while using the form');
  });
});
