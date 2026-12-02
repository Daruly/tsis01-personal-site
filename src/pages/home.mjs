// Home: name, introduction, calls to action, current focus (FR-05).
// No photo: C-27 is not confirmed, so neither an image nor a placeholder is rendered.

import { classes, ledger } from '../components.mjs';
import { html, pageUrl } from '../html.mjs';

export function renderHome(ctx) {
  return html`<h1>${ctx.t('home.heading')}</h1>
${ctx.block('home.intro', (mark) => html`<p${classes('lead', mark.cls)}>${mark.label}${ctx.t('home.intro')}</p>`)}
<div class="cta-row">
<a class="button button-primary" href="${pageUrl(ctx.lang, 'projects')}">${ctx.t('home.cta.projects')}</a>
<a class="button button-secondary" href="${pageUrl(ctx.lang, 'contact')}">${ctx.t('home.cta.contact')}</a>
</div>
${ctx.block('home.focus', (mark) =>
  ledger({ id: 'focus', title: ctx.t('home.focusHeading'), body: html`<p>${ctx.t('home.focus')}</p>`, mark }),
)}`;
}
