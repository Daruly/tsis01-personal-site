// Module on every page: remembers an explicit language choice (design 5.4, FR-03).
// Only a click on a language link is stored; visiting a URL directly stores nothing.

export const STORAGE_KEY = 'preferredLang';
export const LANGUAGES = ['kk', 'ru', 'en'];

/** Returns the language to store for a clicked link, or null. Pure, for tests. */
export function languageOf(link) {
  if (!link) return null;
  const lang = link.getAttribute('data-lang');
  return LANGUAGES.includes(lang) ? lang : null;
}

function onClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  const lang = languageOf(target ? target.closest('a[data-lang]') : null);
  if (!lang) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Storage blocked: navigation still happens, nothing is remembered.
  }
  // No preventDefault: the link always navigates.
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', onClick);
}
