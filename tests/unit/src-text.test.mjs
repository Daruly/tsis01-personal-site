// NFR-07 (review REQ-03): human-language text lives only in content/*.json; templates in
// src/ contain none. A heuristic check, because "human-language text" cannot be decided
// exactly. Every file in src/ is split by a small JavaScript lexer into comments, string
// literals, template literals and code, and the test fails when
//   1. a Cyrillic letter appears anywhere in the file (comments included: they are English);
//   2. the static part of an html`` template has a word of two or more letters in a text
//      node or in an attribute that is shown as text (alt, title, placeholder, aria-label,
//      aria-description, aria-roledescription, aria-valuetext, data-msg-*, data-label*);
//   3. in a module that builds HTML (it imports src/html.mjs), a string literal or a static
//      part of a template, outside comments, looks like a sentence: three or more words of
//      two or more letters in a row.
// Not counted as site text: comments, and in rule 3 the arguments of `new ...Error(...)` and
// `console.*(...)`. They are developer messages, in English like the code (AGENTS.md).
// Modules that build no HTML (build CLI, gate, validation, server files) print developer
// diagnostics only; rules 1 and 2 still apply to them.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { PROJECT_DIR } from '../helpers/paths.mjs';
import { listFiles } from '../helpers/project.mjs';

const SRC_DIR = path.join(PROJECT_DIR, 'src');

const KEYWORDS_BEFORE_EXPRESSION = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await',
]);

/** Cooks the escapes of a string or template chunk (\n, \t, A, \x41, \`, ...). */
function cook(raw) {
  const simple = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };
  return raw.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g, (match, e) => {
    if (e[0] === 'u') return String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    if (e === '\n' || e === '\r\n') return '';
    return simple[e] ?? e;
  });
}

/**
 * Lexes JavaScript source into { comments, strings, templates }. Strings and templates
 * carry their 1-based line and the callee of the innermost call they are an argument of
 * (for example "Error" or "log"); templates also carry their tag and cooked static chunks.
 * Handles escapes, nested ${...}, and regular-expression literals after operators and
 * keywords. Throws on unterminated tokens, so a lexer gap fails the test loudly.
 */
export function lexJs(src) {
  const out = { comments: [], strings: [], templates: [] };
  let i = 0;
  let prev = ''; // previous significant token: an identifier, or a punctuator character
  let prevIsWord = false;
  const calls = []; // callee identifiers of the open parentheses
  const lineAt = (index) => src.slice(0, index).split('\n').length;
  const callee = () => calls.at(-1) ?? '';

  const regexAllowed = () => (prevIsWord ? KEYWORDS_BEFORE_EXPRESSION.has(prev) : !/^[)\]}]$/.test(prev));

  function readQuoted(quote) {
    const start = i;
    i += 1;
    let raw = '';
    while (i < src.length && src[i] !== quote) {
      if (src[i] === '\\') {
        raw += src.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (src[i] === '\n') throw new Error(`unterminated string at line ${lineAt(start)}`);
      raw += src[i];
      i += 1;
    }
    if (i >= src.length) throw new Error(`unterminated string at line ${lineAt(start)}`);
    i += 1;
    out.strings.push({ value: cook(raw), line: lineAt(start), callee: callee() });
  }

  function readTemplate(tag) {
    const start = i;
    i += 1;
    const chunks = [];
    let raw = '';
    for (;;) {
      if (i >= src.length) throw new Error(`unterminated template at line ${lineAt(start)}`);
      const c = src[i];
      if (c === '\\') {
        raw += src.slice(i, i + 2);
        i += 2;
      } else if (c === '`') {
        i += 1;
        break;
      } else if (c === '$' && src[i + 1] === '{') {
        chunks.push(cook(raw));
        raw = '';
        i += 2;
        const saved = { prev, prevIsWord, depth: calls.length };
        prev = '{';
        prevIsWord = false;
        scan(true);
        calls.length = saved.depth;
        ({ prev, prevIsWord } = saved);
      } else {
        raw += c;
        i += 1;
      }
    }
    chunks.push(cook(raw));
    out.templates.push({ tag, chunks, line: lineAt(start), callee: callee() });
  }

  function readRegex() {
    const start = i;
    i += 1;
    let inClass = false;
    for (;;) {
      if (i >= src.length || src[i] === '\n') throw new Error(`unterminated regular expression at line ${lineAt(start)}`);
      const c = src[i];
      if (c === '\\') i += 2;
      else {
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          i += 1;
          break;
        }
        i += 1;
      }
    }
    while (i < src.length && /[a-z]/i.test(src[i])) i += 1;
  }

  /** Scans code; with `untilBrace`, returns after the } that closes a template ${. */
  function scan(untilBrace) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      const next = src[i + 1];
      if (c === '/' && next === '/') {
        const end = src.indexOf('\n', i);
        out.comments.push(src.slice(i, end === -1 ? src.length : end));
        i = end === -1 ? src.length : end;
      } else if (c === '/' && next === '*') {
        const end = src.indexOf('*/', i + 2);
        if (end === -1) throw new Error(`unterminated comment at line ${lineAt(i)}`);
        out.comments.push(src.slice(i, end + 2));
        i = end + 2;
      } else if (c === '"' || c === "'") {
        readQuoted(c);
        prev = 'string';
        prevIsWord = true; // a value: a following / is a division
      } else if (c === '`') {
        // A tag is an identifier right before the backtick, such as html`...`.
        const isIdentifier = prevIsWord && /^[A-Za-z_$][\w$]*$/.test(prev) && !KEYWORDS_BEFORE_EXPRESSION.has(prev);
        readTemplate(isIdentifier && !['string', 'template', 'regex', 'number'].includes(prev) ? prev : '');
        prev = 'template';
        prevIsWord = true;
      } else if (c === '/' && regexAllowed()) {
        readRegex();
        prev = 'regex';
        prevIsWord = true;
      } else if (/\s/.test(c)) {
        i += 1;
      } else if (/[A-Za-z_$]/.test(c)) {
        const word = src.slice(i).match(/^[A-Za-z_$][\w$]*/)[0];
        i += word.length;
        prev = word;
        prevIsWord = true;
      } else if (/\d/.test(c)) {
        i += src.slice(i).match(/^[\w.]+/)[0].length;
        prev = 'number';
        prevIsWord = true;
      } else {
        if (c === '(') calls.push(prevIsWord && !KEYWORDS_BEFORE_EXPRESSION.has(prev) ? prev : '');
        else if (c === ')') calls.pop();
        else if (untilBrace && c === '{') depth += 1;
        else if (untilBrace && c === '}') {
          if (depth === 0) {
            i += 1;
            return;
          }
          depth -= 1;
        }
        prev = c;
        prevIsWord = false;
        i += 1;
      }
    }
    if (untilBrace) throw new Error('unterminated ${ in a template');
  }

  scan(false);
  return out;
}

const CYRILLIC = /\p{Script=Cyrillic}/u;
const WORD = /\p{L}{2,}/u;
const SENTENCE = /\p{L}{2,}(?:[\s,;:'"-]+\p{L}{2,}){2,}/u;
const HOLE = ''; // stands for a ${...} value when the chunks of a template are joined
const TEXT_ATTRIBUTE = /^(alt|title|placeholder|aria-label|aria-description|aria-roledescription|aria-valuetext|data-msg-.*|data-label.*)$/;
const DIAGNOSTIC_CALLEE = /(Error|^log|^error|^warn|^info)$/;

/** Words in the text nodes and text-like attributes of one html`` template. */
function htmlTemplateWords(chunks) {
  const source = chunks.join(HOLE).replace(/<!--[\s\S]*?-->/g, '');
  const found = [];
  const withoutTags = source.replace(/<[!/]?[a-zA-Z][^>]*>?/g, (tag) => {
    for (const m of tag.matchAll(/([^\s"'<>/=]+)\s*=\s*"([^"]*)"/g)) {
      const value = m[2].replaceAll(HOLE, ' ');
      if (TEXT_ATTRIBUTE.test(m[1].toLowerCase()) && WORD.test(value)) found.push(`${m[1]}="${m[2]}"`);
    }
    return ' ';
  });
  const text = withoutTags.replaceAll(HOLE, ' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, ' ');
  const words = text.match(/\p{L}{2,}/gu);
  if (words) found.push(`text: ${words.join(' ')}`);
  return found;
}

const files = listFiles(SRC_DIR).filter((f) => f.endsWith('.mjs'));

describe('no human-language text in src/ (NFR-07, review REQ-03)', () => {
  test('NFR-07: the heuristic finds Cyrillic, template text and sentences in a sample, and ignores comments and errors', () => {
    const sample = [
      "import { html } from './html.mjs';",
      '// A comment is not site text, even as a sentence.',
      "const ok = (x) => x.replace(/\\/\\/+/g, '/') / 2;",
      "throw new Error(`Key ${'k'} is not a string in this file`);",
      "const send = html`<button title=\"Send it\">Send</button><p class=\"a b c\">${'x'}, ${'y'}</p>`;",
      "const lead = 'This sentence is English';",
      "const kk = 'Сәлем';",
    ].join('\n');
    const lexed = lexJs(sample);
    assert.equal(lexed.comments.length, 1);
    assert.deepEqual(htmlTemplateWords(lexed.templates.find((t) => t.tag === 'html').chunks), ['title="Send it"', 'text: Send']);
    assert.deepEqual(lexed.strings.filter((s) => SENTENCE.test(s.value)).map((s) => s.value), ['This sentence is English']);
    assert.equal(lexed.templates.find((t) => t.tag === '').callee, 'Error');
    assert.ok(CYRILLIC.test(sample));
  });

  test(`NFR-07: no Cyrillic letter anywhere in the ${files.length} files of src/`, () => {
    const found = [];
    for (const file of files) {
      const lines = readFileSync(path.join(SRC_DIR, file), 'utf8').split('\n');
      lines.forEach((line, index) => {
        if (CYRILLIC.test(line)) found.push(`src/${file}:${index + 1}: ${line.trim()}`);
      });
    }
    assert.deepEqual(found, []);
  });

  test('NFR-07: no word in the text or text-like attributes of any html`` template in src/', () => {
    const found = [];
    for (const file of files) {
      const { templates } = lexJs(readFileSync(path.join(SRC_DIR, file), 'utf8'));
      for (const t of templates.filter((x) => x.tag === 'html')) {
        for (const word of htmlTemplateWords(t.chunks)) found.push(`src/${file}:${t.line}: ${word}`);
      }
    }
    assert.deepEqual(found, []);
  });

  test('NFR-07: no sentence in the strings and templates of modules that build HTML, outside comments and developer errors', () => {
    const htmlModules = files.filter((file) => /from '(\.\.?\/)+html\.mjs'/.test(readFileSync(path.join(SRC_DIR, file), 'utf8')));
    assert.ok(htmlModules.length >= 10, `only ${htmlModules.length} modules import html.mjs: ${htmlModules.join(', ')}`);
    const found = [];
    for (const file of htmlModules) {
      const { strings, templates } = lexJs(readFileSync(path.join(SRC_DIR, file), 'utf8'));
      // A template is judged as a whole (its chunks joined around each ${...} value), so a
      // tag that an interpolation splits is still recognised as markup.
      const values = [...strings.map((s) => ({ ...s, text: s.value })), ...templates.map((t) => ({ ...t, text: t.chunks.join(HOLE) }))];
      for (const v of values) {
        if (DIAGNOSTIC_CALLEE.test(v.callee)) continue;
        // Markup is checked by the html`` rule above; here only the text between tags counts.
        const text = v.text.replace(/<[!/]?[a-zA-Z][^>]*>?/g, ' ').replaceAll(HOLE, ' ');
        if (SENTENCE.test(text)) found.push(`src/${file}:${v.line}: ${JSON.stringify(v.text.replaceAll(HOLE, '${...}'))}`);
      }
    }
    assert.deepEqual(found, []);
  });
});
