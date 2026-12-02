// Small HTML reader for the generated pages. The build emits well-formed HTML with
// double-quoted attributes, so tag-level regular expressions are sufficient here.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return String.fromCodePoint(n);
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

const TAG_RE = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTR_RE = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export function parseAttributes(source) {
  const attrs = {};
  for (const m of source.matchAll(ATTR_RE)) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

/** All start tags in document order: { name, attrs, index }. Comments are skipped. */
export function tags(html) {
  const source = html.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length));
  return [...source.matchAll(TAG_RE)].map((m) => ({
    name: m[1].toLowerCase(),
    attrs: parseAttributes(m[2] ?? ''),
    index: m.index,
  }));
}

/** Inner HTML of the first element matching `name` whose start tag contains `marker`. */
export function section(html, name, marker = '') {
  const re = new RegExp(`<${name}\\b[^>]*${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>([\\s\\S]*?)</${name}>`, 'i');
  return html.match(re)?.[1] ?? null;
}

/** Text content of a fragment (tags removed, entities decoded, whitespace collapsed). */
export function text(fragment) {
  return decodeEntities(String(fragment).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

/** Links in a fragment: { attrs, text }. */
export function links(fragment) {
  return [...String(fragment).matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((m) => ({
    attrs: parseAttributes(m[1]),
    text: text(m[2]),
  }));
}

/** Contents of every <script> element: { attrs, body }. */
export function scripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map((m) => ({
    attrs: parseAttributes(m[1]),
    body: m[2],
  }));
}
