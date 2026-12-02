// Activities: hobbies, achievements, extracurricular activities (FR-08), text only.
// Each section is an optional block: omitted in a release build until its fact is confirmed.

import { ledger } from '../components.mjs';
import { html } from '../html.mjs';

const SECTIONS = ['hobbies', 'achievements', 'extracurricular'];

export function renderActivities(ctx) {
  const sections = SECTIONS.map((name) =>
    ctx.block(`activities.${name}`, (mark) =>
      ledger({
        id: name,
        title: ctx.t(`activities.${name}.heading`),
        mark,
        body: html`<ul class="plain-list">${ctx.items(`activities.${name}.items`).map((item) => html`<li>${item}</li>`)}</ul>`,
      }),
    ),
  );

  return html`<h1>${ctx.t('activities.heading')}</h1>
<p class="lead">${ctx.t('activities.intro')}</p>
${sections}`;
}
