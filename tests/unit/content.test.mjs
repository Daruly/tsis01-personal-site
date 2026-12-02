// Content parity between kk, ru and en (AC-20, NFR-09) and the fact registry in
// content/profile.json (CON-06, FR-15).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { flatten, formatProblems, isGapMarker, parityProblems } from '../helpers/content.mjs';
import { LANGS, loadContent } from '../helpers/site.mjs';

const { texts, profile } = loadContent();

/**
 * Keys whose value may be the same in all three languages: proper names, technology
 * names and pure placeholders. Kept in the test so that adding English text to the
 * project's own allowlist (profile.json i18n.sameInAllLanguages) cannot hide it.
 */
const SAME_IN_ALL_LANGUAGES = new Set([
  'site.name', // C-01, Latin spelling until the student decides (requirements section 6)
  'home.heading', // "{owner}" placeholder
  'form.mail.signature', // "{name}" placeholder
  'education.courses.items.pp2.title', // course name "Programming Principles 2"
  'projects.items.smartCampus.title', // project name
  'projects.items.jobBoard.title', // project name
]);

describe('content parity (AC-20, NFR-09)', () => {
  test('AC-20 NFR-09: kk, ru and en have identical key sets', () => {
    const missing = parityProblems(texts).filter((p) => p.problem === 'missing');
    assert.equal(missing.length, 0, `Keys missing in a language:\n${formatProblems(missing)}`);
    const sizes = LANGS.map((lang) => Object.keys(flatten(texts[lang])).length);
    assert.ok(sizes[0] > 0, 'content files are empty');
  });

  test('AC-20 NFR-09: no empty values in any language', () => {
    const empty = parityProblems(texts).filter((p) => p.problem === 'empty');
    assert.equal(empty.length, 0, `Empty values:\n${formatProblems(empty)}`);
  });

  test('NFR-09: lists have the same length and strings the same {placeholders} as en', () => {
    const en = flatten(texts.en);
    const placeholders = (v) =>
      [...new Set((Array.isArray(v) ? v : [v]).flatMap((s) => [...String(s).matchAll(/\{([a-zA-Z]+)\}/g)].map((m) => m[1])))]
        .sort()
        .join(',');
    const problems = [];
    for (const lang of ['kk', 'ru']) {
      for (const [key, value] of Object.entries(flatten(texts[lang]))) {
        if (en[key] === undefined) continue;
        if (Array.isArray(value) !== Array.isArray(en[key])) problems.push(`${lang} ${key}: list vs. string`);
        else if (Array.isArray(value) && value.length !== en[key].length) {
          problems.push(`${lang} ${key}: ${value.length} items, en has ${en[key].length}`);
        }
        if (placeholders(value) !== placeholders(en[key])) {
          problems.push(`${lang} ${key}: {${placeholders(value)}} vs. en {${placeholders(en[key])}}`);
        }
      }
    }
    assert.deepEqual(problems, []);
  });

  test('NFR-09: no kk or ru value is identical to en except allowlisted proper and technology names', () => {
    const en = flatten(texts.en);
    const untranslated = [];
    for (const lang of ['kk', 'ru']) {
      for (const [key, value] of Object.entries(flatten(texts[lang]))) {
        if (SAME_IN_ALL_LANGUAGES.has(key) || en[key] === undefined) continue;
        if (JSON.stringify(value) !== JSON.stringify(en[key])) continue;
        // "TODO C-xx" gap markers are not English text; the release gate rejects them (AC-18).
        if (isGapMarker(value)) continue;
        untranslated.push(`${lang} ${key}: ${JSON.stringify(value)}`);
      }
    }
    assert.deepEqual(untranslated, [], `Values left in English:\n${untranslated.join('\n')}`);
  });

  test('AC-20: the parity check names the key and the language when a key is removed from a copy of kk.json', () => {
    const baseline = parityProblems(texts).map((p) => JSON.stringify(p));
    const copy = structuredClone(texts);
    delete copy.kk.form.note;
    copy.ru.footer.privacy = '   ';
    const problems = parityProblems(copy).filter((p) => !baseline.includes(JSON.stringify(p)));
    assert.deepEqual(problems, [
      { lang: 'ru', key: 'footer.privacy', problem: 'empty' },
      { lang: 'kk', key: 'form.note', problem: 'missing' },
    ]);
    // The real files were not touched.
    assert.equal(typeof texts.kk.form.note, 'string');
  });
});

describe('profile facts (CON-06, FR-15)', () => {
  const STATUSES = new Set(['confirmed', 'draft', 'missing']);

  test('CON-06: every fact has a unique id of the form C-NN', () => {
    assert.ok(Array.isArray(profile.facts) && profile.facts.length > 0, 'profile.facts is empty');
    const ids = profile.facts.map((f) => f.id);
    for (const id of ids) assert.match(String(id), /^C-\d{2}$/, `bad fact id ${id}`);
    assert.equal(new Set(ids).size, ids.length, 'duplicate fact ids');
  });

  test('CON-06 FR-15: every fact status is confirmed, draft or missing', () => {
    const bad = profile.facts.filter((f) => !STATUSES.has(f.status)).map((f) => `${f.id}: ${f.status}`);
    assert.deepEqual(bad, []);
  });

  test('CON-06 AC-19: missing facts carry no values', () => {
    const hasValue = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
    const bad = profile.facts
      .filter((f) => f.status === 'missing')
      .filter((f) => f.values !== null && f.values !== undefined && Object.values(f.values).some(hasValue))
      .map((f) => `${f.id}: ${JSON.stringify(f.values)}`);
    assert.deepEqual(bad, []);
  });

  test('CON-06: every fact referenced by blocks and lists exists', () => {
    const ids = new Set(profile.facts.map((f) => f.id));
    const refs = [
      ...Object.entries(profile.blocks ?? {}).flatMap(([key, block]) => block.facts.map((id) => [`blocks.${key}`, id])),
      ...Object.entries(profile.lists ?? {}).flatMap(([name, entries]) => entries.map((e) => [`lists.${name}.${e.key}`, e.fact])),
    ];
    const unknown = refs.filter(([, id]) => !ids.has(id)).map(([where, id]) => `${where} -> ${id}`);
    assert.deepEqual(unknown, []);
  });
});
