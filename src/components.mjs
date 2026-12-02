// Shared page components (design 4.2). No human-language text here: every label
// comes from the content files through the page context.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ASSETS_DIR, INLINE_ICONS, LANGS, PAGES } from './config.mjs';
import { html, pageUrl, raw } from './html.mjs';

const icons = new Map();

/** Loads the self-made icons once and prepares them for inlining. */
function loadIcon(name) {
  if (!INLINE_ICONS.includes(name)) throw new Error(`Unknown icon ${name}`);
  if (!icons.has(name)) {
    const source = readFileSync(path.join(ASSETS_DIR, 'icons', `${name}.svg`), 'utf8')
      .replace(/<\?xml[^>]*>\s*/, '')
      .replace(/\s*xmlns="[^"]*"/, '')
      .trim();
    icons.set(name, source.replace('<svg', `<svg class="icon icon-${name}" aria-hidden="true" focusable="false"`));
  }
  return icons.get(name);
}

/** Decorative inline icon, hidden from assistive technology. */
export function icon(name) {
  return raw(loadIcon(name));
}

/** class attribute from a list of names; nothing when the list is empty. */
export function classes(...names) {
  const list = names.filter(Boolean).join(' ');
  return list ? raw(` class="${list}"`) : '';
}

/** "github.com/Daruly/repo" for display next to a repository link. */
export function displayUrl(url) {
  const { host, pathname } = new URL(url);
  return `${host}${pathname.replace(/\/$/, '')}`;
}

/** External link: same tab, visually hidden hint, decorative icon. */
export function externalLink(ctx, href, label) {
  return html`<a class="external" href="${href}">${label}<span class="visually-hidden"> ${ctx.t('common.opensExternal')}</span>${icon('external')}</a>`;
}

/**
 * Ledger section: h2 in the left column from 64em, content on the right.
 * `mark` comes from ctx.block / ctx.list and adds the draft marker and outline.
 */
export function ledger({ id, title, body, mark = { cls: '', label: '' }, extraClass = '' }) {
  return html`<section id="${id}"${classes('ledger', extraClass, mark.cls)} aria-labelledby="${id}-title">
<h2 class="ledger-title" id="${id}-title">${title}</h2>
<div class="ledger-body">${mark.label}${body}</div>
</section>`;
}

/** Course status as text, never colour only. A missing status shows the fact ID. */
export function statusBadge(ctx, progress, factId) {
  if (!progress) return html`<span class="badge"><span class="fact-gap">${factId}</span></span>`;
  return html`<span class="badge badge-${progress}">${ctx.t(`common.status.${progress}`)}</span>`;
}

/** Language switcher (design 5.2). `hrefFor(lang)` gives the target of each link. */
export function languageSwitcher(ctx, languages, hrefFor) {
  const items = languages.map(
    ({ code, endonym }) =>
      html`<li><a href="${hrefFor(code)}" hreflang="${code}" lang="${code}" data-lang="${code}"${code === ctx.lang ? raw(' aria-current="true"') : ''}>${endonym}</a></li>`,
  );
  return html`<nav class="lang-switcher" aria-label="${ctx.plain('switcher.label')}">
<div class="wrap"><ul>${items}</ul></div>
</nav>`;
}

/** Header with switcher, site name, menu button and main navigation (design 4.1). */
export function siteHeader(ctx, { languages, hrefFor, currentPage }) {
  const links = PAGES.map(
    (p) =>
      html`<li><a href="${pageUrl(ctx.lang, p.slug)}"${p.id === currentPage ? raw(' aria-current="page"') : ''}>${ctx.t(`nav.${p.id}`)}</a></li>`,
  );
  return html`<header class="site-header">
${languageSwitcher(ctx, languages, hrefFor)}
<div class="wrap bar">
<a class="site-name" href="${pageUrl(ctx.lang, '')}">${ctx.t('site.name')}</a>
<button class="menu-button" type="button" hidden aria-expanded="false" aria-controls="site-nav" data-label-open="${ctx.plain('nav.menuOpen')}" data-label-close="${ctx.plain('nav.menuClose')}">${icon('menu')}${icon('close')}<span class="menu-button-label">${ctx.t('nav.menuOpen')}</span></button>
<nav id="site-nav" class="site-nav" aria-label="${ctx.plain('nav.label')}">
<ul>${links}</ul>
</nav>
</div>
</header>`;
}

/** Footer of language pages: contact, privacy, GitHub, copyright, license. */
export function siteFooter(ctx) {
  const github = ctx.block('footer.github', (mark) => {
    const { values } = ctx.fact('C-26');
    return html`<li${classes(mark.cls)}>${mark.label}${externalLink(ctx, values.github, ctx.t('footer.github'))}</li>`;
  });
  return html`<footer class="site-footer">
<div class="wrap">
<ul class="footer-links">
<li><a href="${pageUrl(ctx.lang, 'contact')}">${ctx.t('footer.contact')}</a></li>
<li><a href="${pageUrl(ctx.lang, 'contact')}#privacy">${ctx.t('footer.privacy')}</a></li>
${github}
</ul>
<p>${ctx.t('footer.copyright')}</p>
<p>${ctx.t('footer.license')}</p>
</div>
</footer>`;
}

/** Footer of the root and root 404 pages: one privacy link per language. */
export function trilingualFooter(ctxs) {
  const links = LANGS.map(
    (lang) =>
      html`<li><a href="${pageUrl(lang, 'contact')}#privacy" hreflang="${lang}" lang="${lang}">${ctxs[lang].t('footer.privacy')}</a></li>`,
  );
  return html`<footer class="site-footer">
<div class="wrap">
<ul class="footer-links">${links}</ul>
</div>
</footer>`;
}

/** Skip link; on trilingual pages the text is given in all three languages. */
export function skipLink(ctxs) {
  if (!Array.isArray(ctxs)) return html`<a class="skip-link" href="#main">${ctxs.t('common.skipLink')}</a>`;
  const parts = ctxs.map((c) => html`<span lang="${c.lang}">${c.t('common.skipLink')}</span>`);
  return html`<a class="skip-link" href="#main">${parts}</a>`;
}

/**
 * Draft-only banner at the top of every page. It is a named region landmark, so all
 * page content stays inside landmarks (axe-core `region`). Release builds render
 * nothing here, so release pages do not change.
 */
export function draftBanner(ctxs) {
  const list = Array.isArray(ctxs) ? ctxs : [ctxs];
  if (!list[0].draft) return '';
  const label = list.map((c) => c.plain('common.draftBannerLabel')).join(' / ');
  const parts = list.map((c) => html`<span lang="${c.lang}">${c.t('common.draftBanner')}</span>`);
  return html`<section class="draft-banner" aria-label="${label}">${parts}</section>`;
}
