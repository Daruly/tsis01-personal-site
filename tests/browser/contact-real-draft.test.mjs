// The real draft build (content/ only, no test fixture) while the student has not supplied
// his public contact address (C-25). The Contact page must show the "address not
// configured" state and never compose a mailto: URL without a recipient (AC-10, AC-11,
// FR-15). The contact mechanism itself is tested in contact.test.mjs with the fixture.

import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { captureMailto, capturedMailto, formRequests, useBrowserSuite, withPage } from '../helpers/browser-suite.mjs';
import { LANGS, contactAddress, loadContent } from '../helpers/site.mjs';

const suite = useBrowserSuite({ profileOverride: null });
const { texts, profile } = loadContent();
const c25 = profile.facts.find((f) => f.id === 'C-25');

// Once the student confirms C-25, the real build has an address and this state cannot occur.
const skip = process.env.BASE_URL
  ? 'BASE_URL is set: this test needs a local draft build of the real content'
  : contactAddress(profile)
    ? 'C-25 has an address in content/profile.json; the configured path is covered by contact.test.mjs'
    : false;

test(
  `AC-10 AC-11 FR-15: the real draft build (C-25 "${c25?.status}") shows the address-not-configured state in kk, ru and en and opens no mailto: URL`,
  { skip },
  async () => {
    for (const lang of LANGS) {
      const form = texts[lang].form;

      // Without JavaScript: the fact gap instead of an address, and no mailto: link at all.
      await withPage(
        suite,
        async (page) => {
          await page.goto(suite.url(`/${lang}/contact/`));
          const seen = await page.evaluate(() => ({
            scriptsRan: document.documentElement.classList.contains('js'),
            mailLinks: [...document.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute('href')),
            gap: document.querySelector('.contact-list .contact-value .fact-gap')?.textContent.trim() ?? null,
            to: document.getElementById('contact-form')?.getAttribute('data-to') ?? null,
          }));
          assert.equal(seen.scriptsRan, false, 'JavaScript was disabled');
          assert.deepEqual(seen.mailLinks, [], `${lang}: no mailto: link while C-25 has no address`);
          assert.equal(seen.gap, 'C-25', `${lang}: the missing fact is shown as its C-ID, never as invented text`);
          assert.equal(seen.to, '', `${lang}: the form carries no recipient`);
        },
        { javascript: false },
      );

      // With JavaScript: valid input shows the localized notConfigured message instead of
      // composing a mailto: URL; nothing navigates and nothing is requested.
      await withPage(suite, async (page) => {
        await page.goto(suite.url(`/${lang}/contact/`));
        await page.waitForFunction(() => document.getElementById('contact-form')?.hidden === false);
        await captureMailto(page);
        const hrefBefore = await page.evaluate(() => location.href);
        const requestsBefore = page.requests.length;

        await page.click('#cf-name');
        await page.type('Test Visitor');
        await page.click('label[for="cf-topic-study"]');
        await page.click('#cf-message');
        await page.type('A valid message of more than ten characters.');
        await page.click('#contact-form button[type="submit"]');
        await page.waitForFunction(() => document.getElementById('cf-status')?.textContent.trim() !== '');
        await delay(300);

        const seen = await page.evaluate(() => ({
          status: document.getElementById('cf-status').textContent,
          errors: [...document.querySelectorAll('#contact-form .field-error')].map((e) => e.textContent),
          href: location.href,
        }));
        assert.equal(seen.status, form.status.notConfigured, `${lang}: localized "address not configured" message`);
        assert.deepEqual(seen.errors, ['', '', ''], `${lang}: the input itself was valid`);
        assert.deepEqual(await capturedMailto(page), { events: [], bypassed: [] }, `${lang}: no mailto: URL was composed or opened`);
        assert.equal(seen.href, hrefBefore, `${lang}: the page did not navigate`);
        assert.deepEqual(formRequests(page.requests.slice(requestsBefore)), [], `${lang}: no request was sent`);
      });
    }
  },
);
