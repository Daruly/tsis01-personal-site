// Fact registry: resolves which facts a text key depends on, applies the draft/release
// policy (design 3.5) and logs every fact use with page and language.

import { fillTemplate } from '../assets/js/contact.js';
import { lookup } from './content.mjs';
import { escapeHtml, html, raw } from './html.mjs';

const TODO_RE = /TODO(?:\s+(C-\d{2}))?/g;

export class FactRegistry {
  constructor(profile, mode) {
    this.mode = mode;
    this.facts = new Map(profile.facts.map((f) => [f.id, f]));
    this.blocks = profile.blocks;
    this.lists = profile.lists;
    /** Every fact use: { fact, status, key, page, lang }. */
    this.uses = [];
    /** Release problems keyed by fact|key|page, languages aggregated. */
    this.problems = new Map();
  }

  get(id) {
    const fact = this.facts.get(id);
    if (!fact) throw new Error(`Unknown fact ${id}`);
    return fact;
  }

  status(id) {
    return this.get(id).status;
  }

  /** Blocks whose key equals `key` or is a prefix of it, most general first. */
  matchingBlocks(key) {
    return Object.keys(this.blocks)
      .filter((b) => key === b || key.startsWith(`${b}.`))
      .sort((a, b) => a.length - b.length);
  }

  /** Facts a text key depends on (design 3.1, `blocks`). */
  factsFor(key) {
    return [...new Set(this.matchingBlocks(key).flatMap((b) => this.blocks[b].facts))];
  }

  /** The most specific matching block decides whether the block is required. */
  isRequired(key) {
    const matches = this.matchingBlocks(key);
    if (matches.length === 0) return true;
    return this.blocks[matches[matches.length - 1]].required;
  }

  recordUse(fact, key, page, lang) {
    this.uses.push({ fact, status: this.status(fact), key, page, lang });
  }

  recordProblem(fact, key, page, lang) {
    const id = `${fact}|${key}|${page}`;
    if (!this.problems.has(id)) {
      this.problems.set(id, { fact, status: this.status(fact), key, page, langs: new Set() });
    }
    this.problems.get(id).langs.add(lang);
  }

  /** Non-confirmed facts used in pages, grouped for the draft summary. */
  unverifiedSummary() {
    const byFact = new Map();
    for (const use of this.uses) {
      if (use.status === 'confirmed') continue;
      if (!byFact.has(use.fact)) byFact.set(use.fact, { status: use.status, pages: new Set(), langs: new Set() });
      const entry = byFact.get(use.fact);
      entry.pages.add(use.page);
      entry.langs.add(use.lang);
    }
    return [...byFact.entries()].sort(([a], [b]) => a.localeCompare(b));
  }
}

/**
 * Creates the helpers templates use for one page in one language (design 3.4):
 * t, plain, items, block, list, fact.
 */
export function createPageContext({ registry, texts, lang, page, params }) {
  const draft = registry.mode === 'draft';
  const stack = [];
  let units = 0;

  const covered = (id) => stack.some((frame) => frame.has(id));
  const pendingOf = (ids) => ids.filter((id) => registry.status(id) !== 'confirmed');

  function rawText(key, extra) {
    const value = lookup(texts, lang, key);
    if (typeof value !== 'string') throw new Error(`Key "${key}" in ${lang} is not a string`);
    return fillTemplate(value, { ...params, ...extra });
  }

  /** Logs the facts behind `key`; returns those that are not confirmed and not already marked. */
  function track(key) {
    const ids = registry.factsFor(key);
    for (const id of ids) registry.recordUse(id, key, page, lang);
    const open = pendingOf(ids).filter((id) => !covered(id));
    if (!draft) for (const id of open) registry.recordProblem(id, key, page, lang);
    return open;
  }

  /** Escapes text and shows every `TODO C-xx` as a visible gap marker with its C-ID. */
  function withGaps(text) {
    return raw(
      escapeHtml(text).replace(TODO_RE, (match, id) =>
        `<span class="fact-gap">${id ? id : 'TODO'}</span>`,
      ),
    );
  }

  function marker(ids) {
    const label = lookup(texts, lang, 'common.draftMarker');
    const list = ids.map((id) => `${id} (${registry.status(id)})`).join(', ');
    return html`<span class="draft-marker">${label} <code>${list}</code></span>`;
  }

  const NO_MARK = { cls: '', label: '' };
  const markFor = (ids) => (ids.length && draft ? { cls: 'unverified', label: marker(ids) } : NO_MARK);

  function inline(open, content) {
    if (!open.length || !draft) return content;
    return html`<span class="unverified-inline">${marker(open)} ${content}</span>`;
  }

  function withFrame(ids, fn) {
    stack.push(new Set(ids));
    try {
      return fn();
    } finally {
      stack.pop();
    }
  }

  return {
    lang,
    page,
    draft,

    /** Escaped text of `key` with gap markers; inline-marked if it uses an unmarked unverified fact. */
    t(key, extra) {
      const open = track(key);
      return inline(open, withGaps(rawText(key, extra)));
    },

    /** Plain string for attributes, <title> and data-* values (escaped later by `html`). */
    plain(key, extra) {
      track(key);
      return rawText(key, extra);
    },

    /** Array value of `key`, each item escaped with gap markers. */
    items(key) {
      const open = track(key);
      const value = lookup(texts, lang, key);
      if (!Array.isArray(value)) throw new Error(`Key "${key}" in ${lang} is not a list`);
      return value.map((item) => inline(open, withGaps(fillTemplate(item, params))));
    },

    /**
     * Renders a fact-backed block. `render(mark)` receives `{ cls, label }` to place the
     * draft marker inside its own element. Release: optional blocks with unconfirmed
     * facts are omitted; required ones are rendered and reported to the gate.
     */
    block(key, render) {
      // Nested blocks (for example education.university.major) mark their own facts.
      const ids = registry.factsFor(key);
      for (const id of ids) registry.recordUse(id, key, page, lang);
      const open = pendingOf(ids);
      if (open.length && !draft) {
        if (!registry.isRequired(key)) return '';
        for (const id of open) registry.recordProblem(id, key, page, lang);
      }
      units += 1;
      const unmarked = open.filter((id) => !covered(id));
      return withFrame(ids, () => render(markFor(unmarked)));
    },

    /** Renders `profile.lists[name]`; each entry is an optional block tied to its fact. */
    list(name, render) {
      const entries = registry.lists[name];
      if (!entries) throw new Error(`Unknown list ${name}`);
      const out = [];
      for (const entry of entries) {
        const fact = registry.get(entry.fact);
        registry.recordUse(entry.fact, `lists.${name}.${entry.key}`, page, lang);
        const open = pendingOf([entry.fact]);
        if (open.length && !draft) continue;
        units += 1;
        out.push(withFrame([entry.fact], () => render(entry, fact.values ?? {}, markFor(open))));
      }
      return out;
    },

    /** Language-neutral values of a fact (URLs, technology names, e-mail). */
    fact(id) {
      const fact = registry.get(id);
      registry.recordUse(id, `fact:${id}`, page, lang);
      if (fact.status !== 'confirmed' && !covered(id) && !draft) registry.recordProblem(id, `fact:${id}`, page, lang);
      return { status: fact.status, values: fact.values ?? {} };
    },

    /** Number of fact-backed blocks and list entries rendered (gate rule 5). */
    get units() {
      return units;
    },
  };
}
