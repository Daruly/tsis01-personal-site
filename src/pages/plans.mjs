// Plans: current studies, study and career plans, link to Contact (FR-09).

import { classes } from '../components.mjs';
import { html, pageUrl } from '../html.mjs';

export function renderPlans(ctx) {
  const paragraph = (key, extra) =>
    ctx.block(key, (mark) => html`<p${classes(extra, mark.cls)}>${mark.label}${ctx.t(key)}</p>`);

  return html`<h1>${ctx.t('plans.heading')}</h1>
<div class="prose">
${paragraph('plans.now', 'lead')}
${paragraph('plans.study')}
${paragraph('plans.career')}
</div>
<div class="cta-row">
<a class="button button-primary" href="${pageUrl(ctx.lang, 'contact')}">${ctx.t('plans.cta')}</a>
</div>`;
}
