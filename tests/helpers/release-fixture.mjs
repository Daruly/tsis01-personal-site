// The all-confirmed release fixture (review MNT-01): turns a temporary copy of the project
// into content that must pass the release gate, so each gate rule can be tested by breaking
// exactly one thing. Only copies under .tmp/ are changed; content/ is never written.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FIXTURES_DIR, TMP_DIR } from './paths.mjs';
import { LANGS } from './site.mjs';

export const RELEASE_FIXTURE = path.join(FIXTURES_DIR, 'release-all-confirmed.json');

const TODO_RE = /TODO(?:\s+C-\d{2})?/g;

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

function assertTmpCopy(dir) {
  if (!path.resolve(dir).startsWith(TMP_DIR + path.sep)) throw new Error(`refusing to change ${dir}: not a copy under .tmp/`);
}

/** Replaces every TODO marker in every string of a content tree. */
function resolveTodos(node, replacement) {
  if (typeof node === 'string') return node.replace(TODO_RE, replacement);
  if (Array.isArray(node)) return node.map((item) => resolveTodos(item, replacement));
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, resolveTodos(value, replacement)]));
  }
  return node;
}

/**
 * Applies the fixture to the copy in `dir`: every fact confirmed (fixture values merged
 * into the fact's values), site.origin set, every TODO replaced by the language's text.
 */
export function applyReleaseFixture(dir) {
  assertTmpCopy(dir);
  const fixture = readJson(RELEASE_FIXTURE);
  const profileFile = path.join(dir, 'content', 'profile.json');
  const profile = readJson(profileFile);
  profile.site.origin = fixture.site.origin;
  for (const fact of profile.facts) {
    fact.status = 'confirmed';
    const values = fixture.values[fact.id];
    if (values) fact.values = { ...(fact.values ?? {}), ...values };
  }
  writeJson(profileFile, profile);
  for (const lang of LANGS) {
    const file = path.join(dir, 'content', `${lang}.json`);
    writeJson(file, resolveTodos(readJson(file), fixture.todoReplacement[lang]));
  }
}

/** Reads content/<file> of a copy, lets `change` edit it, and writes it back. */
export function editContent(dir, file, change) {
  assertTmpCopy(dir);
  const full = path.join(dir, 'content', file);
  const data = readJson(full);
  change(data);
  writeJson(full, data);
}
