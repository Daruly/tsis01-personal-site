// HTML building blocks: an escaping tagged template and helpers for trusted fragments.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes the five HTML-significant characters. */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/** A string that is already safe HTML. Only build it through `html` or `raw`. */
export class SafeHtml {
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

/** Marks a trusted fragment (built by this code, never from content files) as safe. */
export function raw(value) {
  return new SafeHtml(String(value));
}

function render(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return escapeHtml(value);
}

/**
 * Tagged template: every interpolated value is escaped unless it is SafeHtml.
 * Arrays are rendered item by item; null, undefined and false render as nothing.
 */
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i += 1) {
    out += render(values[i]) + strings[i + 1];
  }
  return new SafeHtml(out);
}

/** Joins safe fragments with a separator. */
export function join(parts, separator = '') {
  return raw(parts.filter(Boolean).map(render).join(separator));
}

/** Root-absolute URL for a language page; `slug` is '' for the home page. */
export function pageUrl(lang, slug) {
  return slug ? `/${lang}/${slug}/` : `/${lang}/`;
}
