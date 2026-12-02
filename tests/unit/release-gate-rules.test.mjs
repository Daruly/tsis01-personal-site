// Release gate rules against a release that can pass (review MNT-01, REQ-01; FR-06, FR-15,
// FR-16, AC-18, AC-20). The fixture tests/fixtures/release-all-confirmed.json confirms every
// fact with neutral test values and resolves every TODO in a temporary copy under .tmp/;
// that copy must build. Each failing case then breaks exactly one thing in a fresh copy and
// checks that the gate fails for that reason only: the problem types it reports are exactly
// the expected ones. The real content/ and the real dist/ are never touched.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { findDraftArtefacts } from '../../src/gate.mjs';
import { tags } from '../helpers/html.mjs';
import { CONTENT_DIR } from '../helpers/paths.mjs';
import { build, copyProject, listFiles, npmRun, removeDir } from '../helpers/project.mjs';
import { applyReleaseFixture, editContent } from '../helpers/release-fixture.mjs';
import { EXPECTED_FILES, LANGS, loadContent } from '../helpers/site.mjs';

const copies = [];
after(() => copies.forEach(removeDir));

function copy(label) {
  const dir = copyProject(label);
  copies.push(dir);
  return dir;
}

/** A fresh copy with the all-confirmed fixture applied. */
function releaseCopy(label) {
  const dir = copy(label);
  applyReleaseFixture(dir);
  return dir;
}

const output = (result) => `${result.stdout ?? ''}\n${result.stderr ?? ''}`;

/** Fingerprint of the real content/ files, to prove the tests never change them. */
const contentFingerprint = () =>
  readdirSync(CONTENT_DIR)
    .sort()
    .map((name) => `${name} ${createHash('sha256').update(readFileSync(path.join(CONTENT_DIR, name))).digest('hex')}`);
const contentBefore = contentFingerprint();
after(() => assert.deepEqual(contentFingerprint(), contentBefore, 'content/ was changed by the release gate tests'));

/** The problem lines of a failed release build: [{ type, line }]. */
function gateProblems(result) {
  const lines = String(result.stderr ?? '').split(/\r?\n/);
  const header = lines.findIndex((l) => /^Release gate: \d+ problems?\. Nothing written to dist\/\.$/.test(l));
  assert.notEqual(header, -1, `no release gate header:\n${output(result)}`);
  const count = Number(lines[header].match(/(\d+) problem/)[1]);
  const problems = lines
    .slice(header + 1)
    .filter((l) => l.trim())
    .map((line) => ({ type: line.trim().split(/\s+/)[0], line }));
  assert.equal(problems.length, count, `the header counts ${count} problems, ${problems.length} are listed`);
  return problems;
}

/**
 * Draft artefacts found independently of src/gate.mjs: draft-only classes, the draft-marker
 * label of every language and any TODO left in the page.
 */
const DRAFT_CLASSES = new Set(['fact-gap', 'draft-marker', 'draft-banner', 'unverified', 'unverified-inline']);
const { texts } = loadContent();
const MARKER_LABELS = ['Unverified', ...LANGS.map((lang) => texts[lang].common.draftMarker)];
function draftArtefacts(html) {
  const found = [];
  for (const t of tags(html)) {
    for (const name of (t.attrs.class ?? '').split(/\s+/)) if (DRAFT_CLASSES.has(name)) found.push(`<${t.name} class="${name}">`);
  }
  for (const label of MARKER_LABELS) if (html.includes(label)) found.push(`text "${label}"`);
  if (html.includes('TODO')) found.push('TODO');
  return found;
}

describe('release gate with the all-confirmed fixture (review MNT-01)', () => {
  test('FR-16 MNT-01: with every fact confirmed and every TODO resolved, npm run build:release exits 0 and writes 23 pages without any draft artefact', () => {
    const dir = releaseCopy('gate-pass');
    const result = npmRun(dir, 'build:release');
    const out = output(result);
    assert.equal(result.status, 0, `exit code ${result.status}\n${out}`);
    assert.match(out, /Release build: 23 HTML pages written to dist\//, out);

    const dist = path.join(dir, 'dist');
    const htmlFiles = listFiles(dist).filter((f) => f.endsWith('.html'));
    assert.deepEqual(htmlFiles, EXPECTED_FILES.map((p) => p.file).sort());
    const found = htmlFiles.flatMap((file) => draftArtefacts(readFileSync(path.join(dist, file), 'utf8')).map((a) => `${file}: ${a}`));
    assert.deepEqual(found, [], 'draft artefacts in the release build');

    // REQ-01 FR-06: every course of the fixture shows its status as text, not a fact ID.
    for (const lang of LANGS) {
      const html = readFileSync(path.join(dist, lang, 'education', 'index.html'), 'utf8');
      const badges = [...html.matchAll(/<span class="badge badge-(completed|inProgress)">([^<]+)<\/span>/g)];
      assert.equal(badges.length, 3, `${lang}: course status badges`);
      for (const [, progress, label] of badges) assert.equal(label, texts[lang].common.status[progress], `${lang}: ${progress} label`);
    }
  });

  test('REQ-01: the draft-artefact rule finds the banner, markers, outlines, fact gaps and the marker label in every page of a draft build', () => {
    const dir = copy('gate-draft-html');
    const result = build(dir);
    assert.equal(result.status, 0, output(result));
    const dist = path.join(dir, 'dist');
    const labels = ['Unverified', ...LANGS.map((lang) => texts[lang].common.draftMarker)];
    for (const { file, lang } of EXPECTED_FILES) {
      const artefacts = findDraftArtefacts(readFileSync(path.join(dist, file), 'utf8'), labels);
      assert.ok(artefacts.includes('draft-banner'), `${file}: ${artefacts.join(', ')}`);
      // Trilingual pages carry the banner text, and with it the marker label, of all languages.
      for (const l of lang ? [lang] : LANGS) {
        assert.ok(artefacts.includes(`text "${texts[l].common.draftMarker}"`), `${file}: ${l} label missing in ${artefacts.join(', ')}`);
      }
    }
    for (const lang of LANGS) {
      const artefacts = findDraftArtefacts(readFileSync(path.join(dist, lang, 'education', 'index.html'), 'utf8'), labels);
      for (const expected of ['draft-marker', 'unverified', 'fact-gap C-03', 'fact-gap C-06']) {
        assert.ok(artefacts.includes(expected), `${lang}/education: ${expected} not found in ${artefacts.join(', ')}`);
      }
    }
  });

  test('REQ-01 FR-06: a confirmed course without progress (C-06) fails the profile check before rendering and leaves no dist/', () => {
    const dir = releaseCopy('gate-progress');
    editContent(dir, 'profile.json', (profile) => {
      profile.facts.find((f) => f.id === 'C-06').values.progress = null;
    });
    const result = build(dir, ['--release']);
    const out = output(result);
    assert.equal(result.status, 1, `exit code ${result.status}\n${out}`);
    assert.match(out, /content\/profile\.json is invalid:\s+list courses: fact C-06 is confirmed, so values\.progress must be completed or inProgress/, out);
    assert.doesNotMatch(out, /fact C-0[78]/, `only C-06 is reported:\n${out}`);
    assert.equal(existsSync(path.join(dir, 'dist')), false, out);
  });
});

/**
 * One case per gate rule: `change(dir)` breaks one thing in the passing copy; the gate must
 * report exactly `types` (in any order and number) and lines matching every `expect`.
 */
const CASES = [
  {
    rule: 'FACT',
    title: 'AC-18: a missing fact (C-03) is listed with status, key, page and languages',
    change: (dir) =>
      editContent(dir, 'profile.json', (profile) => {
        Object.assign(profile.facts.find((f) => f.id === 'C-03'), { status: 'missing', values: null });
      }),
    types: ['FACT'],
    expect: [
      /FACT\s+C-03\s+missing\s+education\.university\.major\s+page: education\s+langs: kk, ru, en/,
      /FACT\s+C-03\s+missing\s+home\.intro\s+page: home\s+langs: kk, ru, en/,
    ],
  },
  {
    rule: 'TODO',
    title: 'AC-18: a TODO left in one language is listed with key and language (its gap marker too)',
    change: (dir) =>
      editContent(dir, 'en.json', (en) => {
        en.education.university.major = 'Major: TODO C-03';
      }),
    types: ['TODO', 'DRAFT'],
    expect: [/TODO\s+education\.university\.major\s+langs: en\s*$/m, /DRAFT\s+page: education\s+langs: en\s+fact-gap C-03\s*$/m],
  },
  {
    rule: 'KEY',
    title: 'AC-20: an empty value is listed as KEY with key and language',
    change: (dir) =>
      editContent(dir, 'kk.json', (kk) => {
        kk.form.note = '';
      }),
    types: ['KEY'],
    expect: [/KEY\s+form\.note\s+empty\s+langs: kk\s*$/m],
  },
  {
    rule: 'SAME',
    title: 'NFR-09: a ru value left equal to en is listed as untranslated',
    change: (dir) => {
      const en = JSON.parse(readFileSync(path.join(dir, 'content', 'en.json'), 'utf8'));
      editContent(dir, 'ru.json', (ru) => {
        ru.contact.heading = en.contact.heading;
      });
    },
    types: ['SAME'],
    expect: [/SAME\s+contact\.heading\s+same as en\s+langs: ru\s*$/m],
  },
  {
    rule: 'EMPTY',
    title: 'FR-08: a page left without any content block (Activities with C-21 to C-23 in draft) is listed per language',
    change: (dir) =>
      editContent(dir, 'profile.json', (profile) => {
        for (const id of ['C-21', 'C-22', 'C-23']) profile.facts.find((f) => f.id === id).status = 'draft';
      }),
    types: ['EMPTY'],
    expect: LANGS.map((lang) => new RegExp(`EMPTY\\s+page: activities\\s+lang: ${lang}\\s+no content block left`)),
  },
  {
    rule: 'CONFIG',
    title: 'NFR-05: a site.origin with www. is rejected',
    change: (dir) =>
      editContent(dir, 'profile.json', (profile) => {
        profile.site.origin = 'https://www.site.example.test';
      }),
    types: ['CONFIG'],
    expect: [/CONFIG\s+site\.origin "https:\/\/www\.site\.example\.test" is not a bare https:\/\/ origin/],
  },
  {
    rule: 'CONFIG',
    title: 'REQ-01 AC-10: a confirmed C-25 without an address is rejected, and so is the C-25 gap marker it would publish',
    change: (dir) =>
      editContent(dir, 'profile.json', (profile) => {
        profile.facts.find((f) => f.id === 'C-25').values = { email: null };
      }),
    types: ['CONFIG', 'DRAFT'],
    expect: [/CONFIG\s+C-25 contact address is not a valid e-mail address/, /DRAFT\s+page: contact\s+langs: kk, ru, en\s+fact-gap C-25\s*$/m],
  },
  {
    rule: 'TITLE',
    title: 'AC-22: two pages with the same <title> are listed',
    change: (dir) =>
      editContent(dir, 'en.json', (en) => {
        en.meta.plans.title = en.meta.projects.title;
      }),
    types: ['TITLE'],
    expect: [/TITLE\s+"[^"]+" used by en\/projects\/index\.html, en\/plans\/index\.html/],
  },
  {
    rule: 'SIZE',
    title: 'NFR-06: a page over the HTML budget is listed with file and size',
    change: (dir) =>
      editContent(dir, 'en.json', (en) => {
        en.education.courses.intro = 'Test value. '.repeat(3000);
      }),
    types: ['SIZE'],
    expect: [/SIZE\s+en\/education\/index\.html\s+html [\d.]+ KB > 30\.0 KB/],
  },
  {
    rule: 'DRAFT',
    title: 'REQ-01 FR-15: the draft-marker label in release HTML is listed with page and language',
    change: (dir) =>
      editContent(dir, 'en.json', (en) => {
        en.education.courses.intro = 'Unverified test value.';
      }),
    types: ['DRAFT'],
    expect: [/DRAFT\s+page: education\s+langs: en\s+text "Unverified"\s*$/m],
  },
];

describe('one failing case per release gate rule (review MNT-01)', () => {
  for (const c of CASES) {
    test(`FR-16 ${c.rule}: ${c.title}`, () => {
      const dir = releaseCopy(`gate-${c.rule.toLowerCase()}`);
      c.change(dir);
      const result = build(dir, ['--release']);
      const out = output(result);
      assert.equal(result.status, 1, `exit code ${result.status}\n${out}`);
      assert.equal(existsSync(path.join(dir, 'dist')), false, `dist/ exists after a failed release build\n${out}`);
      const problems = gateProblems(result);
      assert.deepEqual([...new Set(problems.map((p) => p.type))].sort(), [...c.types].sort(), `problem types:\n${out}`);
      for (const re of c.expect) assert.match(result.stderr, re, out);
    });
  }
});
