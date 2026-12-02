// Release gate (FR-16, design 3.5): collects every problem, then the build decides.

import { isRecipient } from '../assets/js/contact.js';
import { LANGS } from './config.mjs';
import { checkParity, findTodos, findUntranslated } from './content.mjs';

const langOrder = (langs) => LANGS.filter((l) => langs.has(l)).join(', ');

/** Groups { lang, key } problems so each key is listed once with its languages. */
function byKey(list) {
  const map = new Map();
  for (const { lang, key, detail = '' } of list) {
    const id = `${key}|${detail}`;
    if (!map.has(id)) map.set(id, { key, detail, langs: new Set() });
    map.get(id).langs.add(lang);
  }
  return [...map.values()];
}

/**
 * @param {object} input
 * @param {import('./facts.mjs').FactRegistry} input.registry  release-mode registry with fact problems
 * @param {object} input.texts      language files
 * @param {object} input.profile    profile.json
 * @param {Array}  input.pages      rendered pages: { route, title, units }
 * @param {Array}  input.overBudget size problems from report.mjs
 * @returns {Array<{ type: string, text: string }>}
 */
export function collectProblems({ registry, texts, profile, pages, overBudget }) {
  const problems = [];

  // 1. Facts that are not confirmed in a required block (or used outside any block).
  const factProblems = [...registry.problems.values()].sort(
    (a, b) => a.fact.localeCompare(b.fact) || a.page.localeCompare(b.page) || a.key.localeCompare(b.key),
  );
  for (const p of factProblems) {
    problems.push({ type: 'FACT', text: `${p.fact}  ${p.status}  ${p.key}  page: ${p.page}  langs: ${langOrder(p.langs)}` });
  }

  // 2. TODO in any content value.
  for (const p of byKey(findTodos(texts))) {
    problems.push({ type: 'TODO', text: `${p.key}  langs: ${langOrder(p.langs)}` });
  }

  // 3. Missing or empty keys, array lengths, placeholders.
  for (const p of byKey(checkParity(texts))) {
    problems.push({ type: 'KEY', text: `${p.key}  ${p.detail}  langs: ${langOrder(p.langs)}` });
  }

  // 4. kk or ru value identical to en (untranslated).
  for (const p of byKey(findUntranslated(texts, profile.i18n.sameInAllLanguages))) {
    problems.push({ type: 'SAME', text: `${p.key}  same as en  langs: ${langOrder(p.langs)}` });
  }

  // 5. A content page (any of the six main pages) with no fact-backed block in <main> besides the h1.
  for (const page of pages) {
    if (page.route.kind === 'page' && page.units === 0) {
      problems.push({ type: 'EMPTY', text: `page: ${page.route.page}  lang: ${page.route.lang}  no content block left` });
    }
  }

  // 6. Public origin and contact address.
  const origin = profile.site.origin;
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(origin) || /^https:\/\/www\./i.test(origin)) {
    problems.push({ type: 'CONFIG', text: `site.origin "${origin}" is not a bare https:// origin without www. and trailing slash` });
  }
  const contact = profile.facts.find((f) => f.id === 'C-25');
  if (!contact || !isRecipient(contact.values?.email)) {
    problems.push({ type: 'CONFIG', text: 'C-25 contact address is not a valid e-mail address' });
  }

  // 7. Unique titles.
  const titles = new Map();
  for (const page of pages) {
    if (!titles.has(page.title)) titles.set(page.title, []);
    titles.get(page.title).push(page.route.file);
  }
  for (const [title, files] of titles) {
    if (files.length > 1) problems.push({ type: 'TITLE', text: `"${title}" used by ${files.join(', ')}` });
  }

  // 8. Size budget (NFR-06).
  for (const text of overBudget) problems.push({ type: 'SIZE', text });

  return problems;
}

export function formatProblems(problems) {
  return problems.map((p) => `  ${p.type.padEnd(7)}${p.text}`).join('\n');
}
