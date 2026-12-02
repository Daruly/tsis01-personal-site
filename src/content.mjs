// Loads and validates content/profile.json and content/{kk,ru,en}.json.

import { readFileSync } from 'node:fs';
import path from 'node:path';
// One address check for the build and the contact form, so the release gate accepts
// exactly the addresses the form can write to.
import { isRecipient } from '../assets/js/contact.js';
import { CONTENT_DIR, LANGS } from './config.mjs';

const STATUSES = new Set(['confirmed', 'draft', 'missing']);
const PROGRESS = new Set(['completed', 'inProgress']);
const URL_KEYS = new Set(['repo', 'demo', 'github', 'linkedin', 'telegram', 'url']);
const PLACEHOLDER_RE = /\{([a-zA-Z]+)\}/g;

export class ContentError extends Error {}

function readJson(file) {
  const full = path.join(CONTENT_DIR, file);
  try {
    return JSON.parse(readFileSync(full, 'utf8'));
  } catch (error) {
    throw new ContentError(`Cannot read ${path.relative(process.cwd(), full)}: ${error.message}`);
  }
}

function isHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Schema check of profile.json (design 2.1 step 1). Throws with every structural error. */
function validateProfile(profile, name = 'content/profile.json') {
  const errors = [];
  if (profile.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  const site = profile.site ?? {};
  if (typeof site.origin !== 'string') errors.push('site.origin must be a string');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(site.lastUpdated ?? '')) errors.push('site.lastUpdated must be YYYY-MM-DD');
  if (!isHttpsUrl(site.hostPrivacyPolicy)) errors.push('site.hostPrivacyPolicy must be an https URL');
  const codes = (site.languages ?? []).map((l) => l.code);
  if (codes.join(',') !== LANGS.join(',')) errors.push(`site.languages must be ${LANGS.join(', ')}`);
  for (const l of site.languages ?? []) {
    if (!l.endonym) errors.push(`site.languages: endonym missing for ${l.code}`);
  }

  const ids = new Set();
  for (const fact of profile.facts ?? []) {
    if (!/^C-\d{2}$/.test(fact.id ?? '')) errors.push(`fact id "${fact.id}" must look like C-01`);
    if (ids.has(fact.id)) errors.push(`fact ${fact.id} is listed twice`);
    ids.add(fact.id);
    if (!STATUSES.has(fact.status)) errors.push(`fact ${fact.id}: unknown status "${fact.status}"`);
    if (fact.status === 'missing' && fact.values !== null) errors.push(`fact ${fact.id}: a missing fact must have values: null`);
    if (fact.values !== null && (typeof fact.values !== 'object' || Array.isArray(fact.values))) {
      errors.push(`fact ${fact.id}: values must be an object or null`);
    }
    for (const [key, value] of Object.entries(fact.values ?? {})) {
      if (value === null) continue;
      if (URL_KEYS.has(key) && !isHttpsUrl(value)) errors.push(`fact ${fact.id}: ${key} must be an https URL`);
      if (key === 'email' && !isRecipient(value)) errors.push(`fact ${fact.id}: email is not a plain address`);
      if (key === 'progress' && !PROGRESS.has(value)) errors.push(`fact ${fact.id}: progress must be completed or inProgress`);
      if (key === 'tech' && (!Array.isArray(value) || value.some((t) => typeof t !== 'string' || !t))) {
        errors.push(`fact ${fact.id}: tech must be a list of names`);
      }
    }
  }

  for (const [key, block] of Object.entries(profile.blocks ?? {})) {
    if (!Array.isArray(block.facts) || block.facts.length === 0) errors.push(`block ${key}: facts must be a non-empty list`);
    for (const id of block.facts ?? []) if (!ids.has(id)) errors.push(`block ${key}: unknown fact ${id}`);
    if (typeof block.required !== 'boolean') errors.push(`block ${key}: required must be true or false`);
  }

  for (const [name, entries] of Object.entries(profile.lists ?? {})) {
    const keys = new Set();
    for (const entry of entries) {
      if (keys.has(entry.key)) errors.push(`list ${name}: key ${entry.key} is listed twice`);
      keys.add(entry.key);
      if (!ids.has(entry.fact)) errors.push(`list ${name}: unknown fact ${entry.fact}`);
    }
  }

  // A confirmed course must state its progress; without it the Education page would show
  // the raw fact ID as the course status (review REQ-01, FR-06).
  const factById = new Map((profile.facts ?? []).map((fact) => [fact.id, fact]));
  for (const entry of profile.lists?.courses ?? []) {
    const fact = factById.get(entry.fact);
    if (fact?.status === 'confirmed' && !PROGRESS.has(fact.values?.progress)) {
      errors.push(`list courses: fact ${entry.fact} is confirmed, so values.progress must be completed or inProgress`);
    }
  }

  if (!Array.isArray(profile.i18n?.sameInAllLanguages)) errors.push('i18n.sameInAllLanguages must be a list');

  if (errors.length) throw new ContentError(`${name} is invalid:\n  ${errors.join('\n  ')}`);
}

/** Flattens a content tree into { 'a.b.c': value } with arrays kept as leaves. */
function flatten(tree, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(tree)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) flatten(value, full, out);
    else out[full] = value;
  }
  return out;
}

function placeholders(value) {
  const strings = Array.isArray(value) ? value : [value];
  const found = new Set();
  for (const s of strings) for (const m of String(s).matchAll(PLACEHOLDER_RE)) found.add(m[1]);
  return [...found].sort().join(',');
}

/**
 * Key parity between the three language files (design 2.1 step 2, gate rule 3).
 * Returns a list of { lang, key, detail } problems; English is the reference for shapes.
 */
export function checkParity(texts) {
  const problems = [];
  const flat = Object.fromEntries(LANGS.map((lang) => [lang, flatten(texts[lang])]));
  const allKeys = new Set(LANGS.flatMap((lang) => Object.keys(flat[lang])));
  for (const key of [...allKeys].sort()) {
    for (const lang of LANGS) {
      const value = flat[lang][key];
      if (value === undefined) {
        problems.push({ lang, key, detail: 'missing' });
        continue;
      }
      const strings = Array.isArray(value) ? value : [value];
      if (strings.length === 0 || strings.some((s) => typeof s !== 'string' || s.trim() === '')) {
        problems.push({ lang, key, detail: 'empty' });
      }
      const ref = flat.en[key];
      if (lang === 'en' || ref === undefined) continue;
      if (Array.isArray(ref) !== Array.isArray(value)) problems.push({ lang, key, detail: 'type differs from en' });
      else if (Array.isArray(ref) && ref.length !== value.length) {
        problems.push({ lang, key, detail: `has ${value.length} items, en has ${ref.length}` });
      }
      if (placeholders(ref) !== placeholders(value)) {
        problems.push({ lang, key, detail: `placeholders {${placeholders(value)}} differ from en {${placeholders(ref)}}` });
      }
    }
  }
  return problems;
}

/** Values that still contain TODO (gate rule 2). */
export function findTodos(texts) {
  const problems = [];
  for (const lang of LANGS) {
    for (const [key, value] of Object.entries(flatten(texts[lang]))) {
      const strings = Array.isArray(value) ? value : [value];
      if (strings.some((s) => String(s).includes('TODO'))) problems.push({ lang, key });
    }
  }
  return problems;
}

/** kk or ru values identical to en that are not allowlisted (gate rule 4, NFR-09). */
export function findUntranslated(texts, allowlist) {
  const allowed = new Set(allowlist);
  const problems = [];
  const en = flatten(texts.en);
  for (const lang of LANGS.filter((l) => l !== 'en')) {
    for (const [key, value] of Object.entries(flatten(texts[lang]))) {
      if (allowed.has(key) || en[key] === undefined) continue;
      if (JSON.stringify(value) !== JSON.stringify(en[key])) continue;
      if (JSON.stringify(value).includes('TODO')) continue; // already reported as TODO
      problems.push({ lang, key });
    }
  }
  return problems;
}

/**
 * Test-only profile override (design 2.1): `{ "description"?, "facts": [{ "id", ... }] }`.
 * Each entry replaces the given fields of the existing fact with the same id; everything
 * else still comes from content/profile.json. The result is validated like the real file.
 * Returns a new object; the real profile is not modified and nothing is written to disk.
 */
function applyProfileOverride(profile, override, source = 'profile override') {
  const errors = [];
  if (override === null || typeof override !== 'object' || Array.isArray(override)) {
    throw new ContentError(`${source}: must be a JSON object`);
  }
  for (const key of Object.keys(override)) {
    if (key !== 'description' && key !== 'facts') errors.push(`unknown top-level key "${key}"`);
  }
  if (!Array.isArray(override.facts) || override.facts.length === 0) errors.push('"facts" must be a non-empty list');
  const known = new Set(profile.facts.map((f) => f.id));
  const replacements = new Map();
  for (const entry of override.facts ?? []) {
    if (!known.has(entry?.id)) errors.push(`fact "${entry?.id}" does not exist in content/profile.json`);
    else if (replacements.has(entry.id)) errors.push(`fact ${entry.id} is listed twice`);
    else replacements.set(entry.id, entry);
  }
  if (errors.length) throw new ContentError(`${source} is invalid:\n  ${errors.join('\n  ')}`);
  return {
    ...profile,
    facts: profile.facts.map((fact) => (replacements.has(fact.id) ? { ...fact, ...replacements.get(fact.id) } : fact)),
  };
}

/**
 * Reads all content files and checks profile.json. `profileOverride` is the path of a
 * test-only override file (see applyProfileOverride); the build refuses it in release mode.
 */
export function loadContent({ profileOverride = null } = {}) {
  let profile = readJson('profile.json');
  validateProfile(profile);
  if (profileOverride) {
    let override;
    try {
      override = JSON.parse(readFileSync(profileOverride, 'utf8'));
    } catch (error) {
      throw new ContentError(`Cannot read profile override ${profileOverride}: ${error.message}`);
    }
    profile = applyProfileOverride(profile, override, `Profile override ${profileOverride}`);
    validateProfile(profile, `content/profile.json with override ${profileOverride}`);
  }
  const texts = Object.fromEntries(LANGS.map((lang) => [lang, readJson(`${lang}.json`)]));
  for (const key of profile.i18n.sameInAllLanguages) {
    if (flatten(texts.en)[key] === undefined) {
      throw new ContentError(`i18n.sameInAllLanguages lists ${key}, which is not in content/en.json`);
    }
  }
  return { profile, texts };
}

/** Looks up a dot-separated key; throws when it is missing (no silent fallbacks). */
export function lookup(texts, lang, key) {
  let node = texts[lang];
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object' || !(part in node)) {
      throw new ContentError(`Missing key "${key}" in content/${lang}.json`);
    }
    node = node[part];
  }
  return node;
}
