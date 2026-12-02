// Root chooser `/` (FR-01): prompt in all three languages, links labelled with endonyms.

import { LANGS } from '../config.mjs';
import { html, pageUrl } from '../html.mjs';

export function chooserLinks(languages, hintFor) {
  return html`<ul class="chooser-list">${languages.map(
    ({ code, endonym }) =>
      html`<li><a href="${pageUrl(code, '')}" hreflang="${code}" lang="${code}" data-lang="${code}"><span class="chooser-lang">${endonym}</span>${hintFor ? html`<span class="chooser-hint">${hintFor(code)}</span>` : ''}</a></li>`,
  )}</ul>`;
}

export function renderRoot(ctxs, env) {
  const prompts = LANGS.map((lang) => html`<span lang="${lang}">${ctxs[lang].t('root.prompt')}</span>`);
  return html`<h1 class="chooser-title">${prompts}</h1>
${chooserLinks(env.profile.site.languages)}`;
}
