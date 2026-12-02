// Contact form in a real browser (AC-09, AC-10, AC-11; FR-10, FR-11, NFR-05, NFR-09).
// The local site is a draft build with the contact fixture (C-25 = contact@example.test),
// so these tests check the contact mechanism, not whether the student has supplied his
// real address (that state is checked in contact-real-draft.test.mjs). The mailto: URL is
// read from the form's cancellable `contact:mailto` event, so no mail program is opened
// and nothing leaves the browser.

import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { captureMailto, capturedMailto, describeActive, formRequests, useBrowserSuite, withPage } from '../helpers/browser-suite.mjs';
import { LANGS, contactAddress, fill, loadContent } from '../helpers/site.mjs';

const suite = useBrowserSuite();
const { texts } = loadContent();
/** C-25 of the profile the site under test was built from (fixture locally, real with BASE_URL). */
const c25 = () => suite.profile.facts.find((f) => f.id === 'C-25');
const address = () => contactAddress(suite.profile);

const formState = () => {
  const q = (s) => document.querySelector(s);
  const radios = [...document.querySelectorAll('input[name="topic"]')];
  return {
    href: location.href,
    hidden: q('#contact-form')?.hidden ?? null,
    noValidate: q('#contact-form')?.noValidate ?? null,
    errors: { name: q('#cf-name-error')?.textContent, topic: q('#cf-topic-error')?.textContent, message: q('#cf-message-error')?.textContent },
    invalid: {
      name: q('#cf-name')?.getAttribute('aria-invalid'),
      topic: radios.map((r) => r.getAttribute('aria-invalid')),
      message: q('#cf-message')?.getAttribute('aria-invalid'),
    },
    describedBy: {
      name: q('#cf-name')?.getAttribute('aria-describedby') ?? '',
      topic: q('#cf-topic-error')?.closest('fieldset')?.getAttribute('aria-describedby') ?? '',
      message: q('#cf-message')?.getAttribute('aria-describedby') ?? '',
    },
    status: q('#cf-status')?.textContent,
    statusRole: q('#cf-status')?.getAttribute('role'),
    focus: document.activeElement?.id,
  };
};

async function openContact(page, lang) {
  await page.goto(suite.url(`/${lang}/contact/`));
  await page.waitForFunction(() => document.getElementById('contact-form')?.hidden === false);
  await captureMailto(page);
}

async function fillForm(page, { name, topic, message }) {
  if (name) {
    await page.click('#cf-name');
    await page.type(name);
  }
  if (topic) await page.click(`label[for="cf-topic-${topic}"]`);
  if (message) {
    await page.click('#cf-message');
    await page.type(message);
  }
}

/** Parses mailto:recipient?name=value&... without decoding before splitting. */
function parseMailto(url) {
  const rest = url.slice('mailto:'.length);
  const q = rest.indexOf('?');
  const recipient = decodeURIComponent(q === -1 ? rest : rest.slice(0, q));
  const fields = q === -1 ? [] : rest.slice(q + 1).split('&').map((pair) => {
    const eq = pair.indexOf('=');
    return { name: pair.slice(0, eq).toLowerCase(), value: decodeURIComponent(pair.slice(eq + 1)) };
  });
  return { recipient, fields };
}

describe('contact form (AC-09, AC-10)', () => {
  for (const lang of LANGS) {
    const v = texts[lang].form.validation;

    test(`AC-09 NFR-09: on /${lang}/contact/ empty and too short input shows localized, linked errors and does not navigate`, async () => {
      await withPage(suite, async (page) => {
        await openContact(page, lang);
        const start = await page.evaluate(formState);
        assert.equal(start.noValidate, true, 'novalidate: no browser-language bubbles');
        // A11Y-01: the live region must already be in the accessibility tree while it is
        // still empty, otherwise screen readers may not announce the text set on submit.
        assert.equal(start.status, '', 'the status region is empty before submit');
        const region = await page.axNode('#cf-status');
        assert.ok(region, 'no #cf-status element');
        assert.equal(region.ignored, false, `#cf-status is ignored in the accessibility tree before submit (${region.ignoredReasons.join(', ')})`);
        assert.equal(region.role, 'status', 'accessibility role of #cf-status before submit');
        assert.equal(region.live, 'polite', 'live setting of #cf-status before submit');
        const requestsBefore = page.requests.length;

        await page.click('#contact-form button[type="submit"]');
        await page.waitForFunction(() => document.getElementById('cf-status')?.textContent.trim() !== '');
        let seen = await page.evaluate(formState);
        assert.deepEqual(seen.errors, { name: v.required, topic: v.required, message: v.required });
        assert.deepEqual(seen.invalid, { name: 'true', topic: ['true', 'true', 'true'], message: 'true' });
        assert.match(seen.describedBy.name, /\bcf-name-error\b/);
        assert.match(seen.describedBy.topic, /\bcf-topic-error\b/);
        assert.match(seen.describedBy.message, /\bcf-message-error\b/);
        assert.equal(seen.statusRole, 'status', 'errors are announced through a status region');
        assert.equal(seen.status, v.fixErrors);
        assert.equal(seen.focus, 'cf-name', `focus on ${await page.evaluate(describeActive)}`);

        await fillForm(page, { name: 'A', topic: 'study', message: 'short' });
        await page.click('#contact-form button[type="submit"]');
        await page.waitForFunction(() => document.activeElement?.id === 'cf-name');
        seen = await page.evaluate(formState);
        assert.deepEqual(seen.errors, { name: fill(v.tooShort, { min: 2 }), topic: '', message: fill(v.tooShort, { min: 10 }) });
        assert.deepEqual(seen.invalid, { name: 'true', topic: [null, null, null], message: 'true' });

        await delay(300);
        assert.equal(seen.href, start.href, 'the page did not navigate');
        assert.deepEqual(await capturedMailto(page), { events: [], bypassed: [] }, 'no mailto: was composed or opened');
        assert.deepEqual(formRequests(page.requests.slice(requestsBefore)), [], 'no request was sent');
      });
    });

    test(`AC-10 NFR-05: on /${lang}/contact/ valid input opens a mailto: URL addressed only to the contact address (C-25)`, async () => {
      await withPage(suite, async (page) => {
        await openContact(page, lang);
        const name = 'Test Visitor&cc=evil@example.com';
        const message = 'Hello Ali,\nx&cc=evil@example.com\nBcc: evil@example.com\n100% sure? #yes';
        await fillForm(page, { name, topic: 'project', message });
        const typed = await page.evaluate(() => ({ name: document.getElementById('cf-name').value, message: document.getElementById('cf-message').value }));
        assert.deepEqual(typed, { name, message }, 'typed input');
        const requestsBefore = page.requests.length;
        const hrefBefore = await page.evaluate(() => location.href);

        await page.click('#contact-form button[type="submit"]');
        await page.waitForFunction(() => window.__mailtoEvents?.length > 0, [], 5000);
        await delay(300);

        const { events, bypassed } = await capturedMailto(page);
        assert.equal(events.length, 1, JSON.stringify(events));
        assert.equal(events[0].cancelable, true, 'the hook event is cancellable');
        assert.equal(events[0].target, 'contact-form', 'the hook event is dispatched on the form');
        assert.deepEqual(bypassed, [], 'no navigation bypassed the hook');
        const url = events[0].url;
        assert.match(url, /^mailto:/, url);
        assert.doesNotMatch(url, /[\s#]/, 'no raw whitespace or fragment');
        const { recipient, fields } = parseMailto(url);
        const form = texts[lang].form;
        assert.deepEqual(fields.map((f) => f.name), ['subject', 'body'], `only subject and body: ${url}`);
        assert.equal(fields[0].value, fill(form.mail.subject, { topic: form.topic.options.project, name }));
        assert.equal(fields[1].value, `${message.replace(/\n/g, '\r\n')}\r\n\r\n${fill(form.mail.signature, { name })}`);
        assert.equal(await page.evaluate(() => location.href), hrefBefore, 'the page itself did not navigate');
        assert.deepEqual(formRequests(page.requests.slice(requestsBefore)), [], 'no request to the web server');

        const ADDRESS = address();
        assert.ok(
          ADDRESS,
          `C-25 is "${c25()?.status}" with no address in the profile of the site under test, so the form has no recipient: ${url.slice(0, 60)}...`,
        );
        assert.equal(recipient, ADDRESS, `recipient of ${url.slice(0, 80)}`);
        assert.equal(await page.evaluate(() => document.getElementById('cf-status').textContent), fill(form.status.opened, { email: ADDRESS }));
      });
    });
  }
});

describe('without JavaScript (AC-11)', () => {
  for (const lang of LANGS) {
    test(`AC-11 FR-11: on /${lang}/contact/ without JavaScript the address is shown as text and mailto: link next to GitHub`, async () => {
      await withPage(
        suite,
        async (page) => {
          await page.goto(suite.url(`/${lang}/contact/`));
          const seen = await page.evaluate(() => {
            const list = document.querySelector('.contact-list');
            const shown = (el) => !!el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden';
            const mail = list?.querySelector('a[href^="mailto:"]');
            return {
              scriptsRan: document.documentElement.classList.contains('js'),
              formShown: shown(document.getElementById('contact-form')),
              github: shown(list?.querySelector('a[href="https://github.com/Daruly"]')),
              mailHref: mail?.getAttribute('href') ?? null,
              mailText: mail?.textContent.trim() ?? null,
              mailShown: shown(mail),
              values: [...(list?.querySelectorAll('.contact-value') ?? [])].map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
            };
          });
          assert.equal(seen.scriptsRan, false, 'JavaScript was disabled');
          assert.equal(seen.formShown, false, 'the form needs JavaScript and stays hidden');
          assert.ok(seen.github, 'GitHub profile link visible');
          const ADDRESS = address();
          assert.ok(seen.mailHref, `no mailto: link in the contact details; shown values: ${JSON.stringify(seen.values)} (C-25 is "${c25()?.status}")`);
          assert.ok(ADDRESS, `C-25 is "${c25()?.status}" in the profile of the site under test`);
          assert.equal(seen.mailHref, `mailto:${ADDRESS}`);
          assert.equal(seen.mailText, ADDRESS);
          assert.ok(seen.mailShown, 'address link visible');
        },
        { javascript: false },
      );
    });
  }
});
