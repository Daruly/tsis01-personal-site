// Projects and "other experience" (FR-07). Public repositories only; a demo link
// only when the fact carries a confirmed demo URL.

import { classes, displayUrl, externalLink, ledger } from '../components.mjs';
import { html } from '../html.mjs';

export function renderProjects(ctx) {
  const projects = ctx.list('projects', (entry, values, mark) => {
    const base = `projects.items.${entry.key}`;
    const tech = (values.tech ?? []).map((name) => html`<li>${name}</li>`);
    const demo = values.demo
      ? html` ${externalLink(ctx, values.demo, ctx.t('projects.labels.demo'))}`
      : '';
    return ledger({
      id: `project-${entry.key}`,
      title: ctx.t(`${base}.title`),
      mark,
      extraClass: 'project',
      body: html`<p>${ctx.t(`${base}.summary`)}</p>
<dl class="facts">
<div><dt>${ctx.t('projects.labels.tech')}</dt><dd><ul class="tech-list">${tech}</ul></dd></div>
<div><dt>${ctx.t('projects.labels.role')}</dt><dd>${ctx.t(`${base}.role`)}</dd></div>
</dl>
<p class="entry-link">${externalLink(ctx, values.repo, ctx.t('projects.labels.source'))} <span class="meta">${displayUrl(values.repo)}</span>${demo}</p>`,
    });
  });

  const other = ctx.list(
    'otherExperience',
    (entry, values, mark) =>
      html`<li${classes(mark.cls)}>${mark.label}${ctx.t(`projects.other.items.${entry.key}`)}</li>`,
  );

  // A heading without entries is left out (no empty sections in a release build).
  const otherSection = other.length
    ? ledger({
        id: 'other-experience',
        title: ctx.t('projects.other.heading'),
        body: html`<ul class="plain-list">${other}</ul>`,
      })
    : '';

  return html`<h1>${ctx.t('projects.heading')}</h1>
<p class="lead">${ctx.t('projects.intro')}</p>
${projects}
${otherSection}`;
}
