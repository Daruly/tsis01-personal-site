// 404 pages (FR-13): one per language inside the shared layout, plus a trilingual root 404.

import { LANGS } from '../config.mjs';
import { html, pageUrl } from '../html.mjs';
import { chooserLinks } from './root.mjs';

export function renderNotFound(ctx) {
  return html`<h1>${ctx.t('errors.notFound.heading')}</h1>
<p class="lead">${ctx.t('errors.notFound.text')}</p>
<div class="cta-row">
<a class="button button-primary" href="${pageUrl(ctx.lang, '')}">${ctx.t('errors.notFound.homeLink')}</a>
</div>`;
}

export function renderRootNotFound(ctxs, env) {
  const headings = LANGS.map((lang) => html`<span lang="${lang}">${ctxs[lang].t('errors.notFound.heading')}</span>`);
  const texts = LANGS.map((lang) => html`<p lang="${lang}">${ctxs[lang].t('errors.notFound.text')}</p>`);
  return html`<h1 class="chooser-title">${headings}</h1>
${texts}
${chooserLinks(env.profile.site.languages, (lang) => ctxs[lang].t('errors.notFound.homeLink'))}`;
}
