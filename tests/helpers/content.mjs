// Content checks written independently of src/content.mjs (NFR-09, AC-20).

import { LANGS } from './site.mjs';

/** { 'a.b.c': value } with arrays kept as leaves. */
export function flatten(tree, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(tree)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) flatten(value, full, out);
    else out[full] = value;
  }
  return out;
}

const isBlank = (value) => typeof value !== 'string' || value.trim() === '';

/**
 * Key-set and empty-value problems across the three language files.
 * Returns [{ lang, key, problem: 'missing' | 'empty' }].
 */
export function parityProblems(texts) {
  const flat = Object.fromEntries(LANGS.map((lang) => [lang, flatten(texts[lang])]));
  const keys = new Set(LANGS.flatMap((lang) => Object.keys(flat[lang])));
  const problems = [];
  for (const key of [...keys].sort()) {
    for (const lang of LANGS) {
      const value = flat[lang][key];
      if (value === undefined) {
        problems.push({ lang, key, problem: 'missing' });
      } else if (Array.isArray(value) ? value.length === 0 || value.some(isBlank) : isBlank(value)) {
        problems.push({ lang, key, problem: 'empty' });
      }
    }
  }
  return problems;
}

export const formatProblems = (list) => list.map((p) => `${p.lang} ${p.key}: ${p.problem}`).join('\n');

/** A value made only of `TODO C-xx` gap markers is a content gap, not English text. */
export const isGapMarker = (value) =>
  (Array.isArray(value) ? value : [value]).every((s) => /^\s*TODO(\s+C-\d{2})?\s*$/.test(String(s)));
