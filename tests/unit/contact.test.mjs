// Contact form logic from assets/js/contact.js (FR-10, AC-09, AC-10, NFR-05, design 7.3).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LIMITS, MAILTO_EVENT, TOPICS, buildMailto, isRecipient, messageFor, validate } from '../../assets/js/contact.js';
import { LANGS, loadContent } from '../helpers/site.mjs';

const { texts } = loadContent();
const TO = 'student@example.com';
const valid = { name: 'Ali', topic: 'study', message: 'Hello, this is fine.' };

/** Splits a mailto: URL into recipient and raw query fields without decoding them first. */
function parseMailto(url) {
  assert.ok(url.startsWith('mailto:'), `not a mailto URL: ${url}`);
  const rest = url.slice('mailto:'.length);
  const q = rest.indexOf('?');
  const recipient = q === -1 ? rest : rest.slice(0, q);
  const fields = q === -1 ? [] : rest.slice(q + 1).split('&').map((pair) => {
    const eq = pair.indexOf('=');
    return { name: pair.slice(0, eq), value: decodeURIComponent(pair.slice(eq + 1)) };
  });
  return { recipient: decodeURIComponent(recipient), fields };
}

describe('validate() (AC-09)', () => {
  test('AC-09: empty name, topic and message are each reported as required', () => {
    const result = validate({ name: '', topic: '', message: '' });
    assert.equal(result.valid, false);
    assert.deepEqual(result.errors, { name: { code: 'required' }, topic: { code: 'required' }, message: { code: 'required' } });
    assert.deepEqual(validate(undefined).errors, result.errors, 'missing input object');
  });

  test('AC-09: whitespace-only input counts as empty after trimming', () => {
    const result = validate({ name: ' \t\n ', topic: 'study', message: '\r\n   \n' });
    assert.deepEqual(result.errors, { name: { code: 'required' }, message: { code: 'required' } });
  });

  test('AC-09 FR-10: name must be 2 to 80 characters, counted in code points', () => {
    assert.equal(LIMITS.name.min, 2);
    assert.equal(LIMITS.name.max, 80);
    assert.deepEqual(validate({ ...valid, name: 'A' }).errors, { name: { code: 'tooShort', min: 2 } });
    assert.equal(validate({ ...valid, name: 'Әл' }).valid, true, 'two Kazakh letters');
    assert.equal(validate({ ...valid, name: '😀a' }).valid, true, 'astral character counts once');
    assert.equal(validate({ ...valid, name: 'ж'.repeat(80) }).valid, true, '80 Cyrillic letters');
    assert.deepEqual(validate({ ...valid, name: 'ж'.repeat(81) }).errors, { name: { code: 'tooLong', max: 80 } });
  });

  test('AC-09 FR-10: message must be 10 to 1000 characters, counted in code points', () => {
    assert.equal(LIMITS.message.min, 10);
    assert.equal(LIMITS.message.max, 1000);
    assert.deepEqual(validate({ ...valid, message: 'too short' }).errors, { message: { code: 'tooShort', min: 10 } });
    assert.equal(validate({ ...valid, message: 'қ'.repeat(10) }).valid, true, '10 Kazakh letters');
    assert.equal(validate({ ...valid, message: 'ә'.repeat(1000) }).valid, true, '1000 letters');
    assert.deepEqual(validate({ ...valid, message: 'ә'.repeat(1001) }).errors, { message: { code: 'tooLong', max: 1000 } });
  });

  test('AC-09: values are trimmed, name whitespace collapsed, control characters removed', () => {
    const result = validate({ name: '  Ali \t  Aidaruly\n', topic: 'project', message: '\r\n  line one\r\nline\u0007 two\rthree  \n' });
    assert.equal(result.valid, true);
    assert.equal(result.values.name, 'Ali Aidaruly');
    assert.equal(result.values.message, 'line one\nline two\nthree');
    assert.equal(validate({ ...valid, name: 'A\u0000\u0008' }).errors.name.code, 'tooShort', 'control characters do not count');
  });

  test('AC-09 FR-10: topic accepts only study, project and other', () => {
    assert.deepEqual([...TOPICS], ['study', 'project', 'other']);
    for (const topic of TOPICS) assert.equal(validate({ ...valid, topic }).valid, true, topic);
    for (const topic of ['', 'Study', 'evil', '__proto__', 'toString', undefined, null, 1, ['study']]) {
      const result = validate({ ...valid, topic });
      assert.deepEqual(result.errors, { topic: { code: 'required' } }, `topic ${JSON.stringify(topic)}`);
      assert.equal(result.values.topic, '');
    }
  });

  test('AC-09 NFR-09: every error code has a localized message in kk, ru and en', () => {
    const codes = [{ code: 'required' }, { code: 'tooShort', min: 2 }, { code: 'tooLong', max: 80 }];
    for (const lang of LANGS) {
      const v = texts[lang].form.validation;
      const messages = { required: v.required, tooShort: v.tooShort, tooLong: v.tooLong };
      for (const error of codes) {
        const message = messageFor(error, messages);
        assert.ok(message.trim().length > 0, `${lang} ${error.code} is empty`);
        assert.doesNotMatch(message, /[{}]/, `${lang} ${error.code} keeps a placeholder: ${message}`);
      }
      assert.equal(messageFor({ code: 'required' }, messages), v.required);
      assert.equal(messageFor({ code: 'tooShort', min: 10 }, messages), v.tooShort.replaceAll('{min}', '10'));
      assert.equal(messageFor({ code: 'tooLong', max: 1000 }, messages), v.tooLong.replaceAll('{max}', '1000'));
    }
    const kk = texts.kk.form.validation;
    const en = texts.en.form.validation;
    assert.notEqual(kk.required, en.required, 'kk and en messages differ');
  });
});

describe('buildMailto() (AC-10, NFR-05)', () => {
  test('AC-10: subject and body are percent-encoded from the input, in all three languages', () => {
    for (const lang of LANGS) {
      const form = texts[lang].form;
      const name = 'Әлия Ivanova-Петрова';
      const message = 'Hello & welcome? 100% sure #1 = ok + more;\nSecond line: ә ұ ү һ і';
      const url = buildMailto({
        to: TO,
        subjectTemplate: form.mail.subject,
        signatureTemplate: form.mail.signature,
        topicLabel: form.topic.options.project,
        name,
        message,
      });
      const subject = form.mail.subject.split('{topic}').join(form.topic.options.project).split('{name}').join(name);
      const body = `${message.replace(/\n/g, '\r\n')}\r\n\r\n${form.mail.signature.split('{name}').join(name)}`;
      assert.equal(url, `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, lang);
      assert.match(url, /^mailto:[^?]+\?subject=[A-Za-z0-9%\-_.!~*'()]*&body=[A-Za-z0-9%\-_.!~*'()]*$/, `${lang}: only unreserved characters`);
      assert.ok(url.includes('%D3%99'), `${lang}: Kazakh letter ә is UTF-8 percent-encoded`);
    }
  });

  test('AC-10 NFR-05: "x&cc=evil@example.com" and similar input stay inside subject and body', () => {
    const name = 'x&cc=evil@example.com';
    const message = 'Hi?cc=a@b.c&bcc=evil@example.com&to=evil@example.com#frag %0D%0ABcc: evil@example.com';
    const url = buildMailto({ to: TO, subjectTemplate: '{topic}: {name}', signatureTemplate: '{name}', topicLabel: 'Other&to=x@y.z', name, message });
    const { recipient, fields } = parseMailto(url);
    assert.equal(recipient, TO, 'only the contact address is a recipient');
    assert.deepEqual(fields.map((f) => f.name), ['subject', 'body'], 'no extra header fields');
    assert.equal(fields[0].value, `Other&to=x@y.z: ${name}`);
    assert.equal(fields[1].value, `${message}\r\n\r\n${name}`);
    assert.doesNotMatch(url, /[#\s]/, 'no raw fragment or whitespace');
    assert.equal(url.split('?').length, 2, 'exactly one ?');
  });

  test('AC-10 NFR-05: line breaks cannot add mail headers or recipients', () => {
    const hostile = { name: 'Eve\r\nBcc: evil@example.com', topic: 'other', message: 'Hello there\r\nCc: evil@example.com\nTo: evil@example.com' };
    const { values } = validate(hostile);
    assert.doesNotMatch(values.name, /[\r\n]/, 'validate() keeps the name on one line');
    const url = buildMailto({ to: TO, subjectTemplate: '{topic}: {name}', signatureTemplate: '{name}', topicLabel: 'Other', name: values.name, message: values.message });
    assert.doesNotMatch(url, /[\r\n]/, 'no raw line break in the URL');
    const { recipient, fields } = parseMailto(url);
    assert.equal(recipient, TO);
    assert.deepEqual(fields.map((f) => f.name), ['subject', 'body']);
    assert.doesNotMatch(fields[0].value, /[\r\n]/, 'subject is one line');
    assert.equal(fields[1].value, 'Hello there\r\nCc: evil@example.com\r\nTo: evil@example.com\r\n\r\nEve Bcc: evil@example.com');
    // Even unvalidated input with CRLF is encoded, never emitted raw.
    const raw = buildMailto({ to: TO, subjectTemplate: '{name}', signatureTemplate: '{name}', topicLabel: '', name: 'a\r\nBcc: e@x.y', message: 'm' });
    assert.ok(raw.includes('subject=a%0D%0ABcc%3A%20e%40x.y'), raw);
  });

  test('AC-10: $ patterns in input stay literal in the subject', () => {
    const url = buildMailto({ to: TO, subjectTemplate: '{topic}: {name}', signatureTemplate: '{name}', topicLabel: "$' $`", name: '$& $1 $$', message: 'message text' });
    assert.equal(parseMailto(url).fields[0].value, "$' $`: $& $1 $$");
  });

  test('AC-10: without a configured address (empty or missing C-25) no mailto: URL is composed', () => {
    for (const to of ['', '   ', undefined, null, 'C-25', '@example.com', 'student@']) {
      assert.equal(isRecipient(to), false, JSON.stringify(to));
      assert.throws(
        () => buildMailto({ to, subjectTemplate: '{name}', signatureTemplate: '{name}', topicLabel: '', name: 'n', message: 'm' }),
        /recipient/i,
        JSON.stringify(to),
      );
    }
    assert.equal(isRecipient(TO), true);
    assert.equal(isRecipient('contact@example.test'), true, 'the reserved test address of the browser fixture');
  });

  test('AC-10 NFR-09: the "address not configured" message exists in kk, ru and en and differs from the "opened" message', () => {
    for (const lang of LANGS) {
      const status = texts[lang].form.status;
      assert.equal(typeof status.notConfigured, 'string', `${lang} form.status.notConfigured`);
      assert.ok(status.notConfigured.trim().length > 0, `${lang} form.status.notConfigured is empty`);
      assert.doesNotMatch(status.notConfigured, /[{}]|TODO/, `${lang}: no placeholder or TODO`);
      assert.notEqual(status.notConfigured, status.opened, lang);
    }
    assert.notEqual(texts.kk.form.status.notConfigured, texts.en.form.status.notConfigured);
    assert.notEqual(texts.ru.form.status.notConfigured, texts.en.form.status.notConfigured);
  });

  test('AC-10: the testability hook keeps its documented event name (design 7.3)', () => {
    assert.equal(MAILTO_EVENT, 'contact:mailto');
  });

  test('AC-10 NFR-05: the recipient must be one plain address', () => {
    const hostile = [
      'a@example.com,evil@example.com',
      'a@example.com?cc=evil@example.com',
      'a@example.com\r\nBcc: e@x.y',
      'not an address',
      'javascript:alert(1)',
      // An encoded comma and @ decode to a second recipient in the mail program (review SEC-03).
      'me%2Cattacker%40evil.example@example.com',
    ];
    for (const to of hostile) {
      assert.equal(isRecipient(to), false, JSON.stringify(to));
      assert.throws(
        () => buildMailto({ to, subjectTemplate: '{name}', signatureTemplate: '{name}', topicLabel: '', name: 'n', message: 'm' }),
        /recipient/i,
        JSON.stringify(to),
      );
    }
  });
});
