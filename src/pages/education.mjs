// Education: university, previous school, learning portfolio (FR-06). No grades.

import { classes, displayUrl, externalLink, ledger, statusBadge } from '../components.mjs';
import { html } from '../html.mjs';

export function renderEducation(ctx) {
  const university = ctx.block('education.university', (mark) =>
    ledger({
      id: 'university',
      title: ctx.t('education.university.heading'),
      mark,
      body: html`<p class="entity"><strong>${ctx.t('education.university.name')}</strong>, ${ctx.t('education.university.city')}</p>
${ctx.block('education.university.major', (m) => html`<p${classes(m.cls)}>${m.label}${ctx.t('education.university.major')}</p>`)}
${ctx.block('education.university.year', (m) => html`<p${classes(m.cls)}>${m.label}${ctx.t('education.university.year')}</p>`)}`,
    }),
  );

  const school = ctx.block('education.school', (mark) =>
    ledger({
      id: 'school',
      title: ctx.t('education.school.heading'),
      mark,
      body: html`<p class="entity"><strong>${ctx.t('education.school.name')}</strong></p>
<p>${ctx.t('education.school.note')}</p>`,
    }),
  );

  const courses = ctx.list('courses', (entry, values, mark) => {
    const base = `education.courses.items.${entry.key}`;
    const repo = values.repo
      ? html`<p class="entry-link">${externalLink(ctx, values.repo, ctx.t('education.courses.repo'))} <span class="meta">${displayUrl(values.repo)}</span></p>`
      : '';
    return html`<li${classes('entry', mark.cls)}>${mark.label}
<h3>${ctx.t(`${base}.title`)}</h3>
<p class="entry-status">${statusBadge(ctx, values.progress, entry.fact)}</p>
<p>${ctx.t(`${base}.summary`)}</p>
${repo}</li>`;
  });

  const courseSection = ledger({
    id: 'courses',
    title: ctx.t('education.courses.heading'),
    body: html`<p>${ctx.t('education.courses.intro')}</p>
${courses.length ? html`<ul class="entry-list">${courses}</ul>` : ''}`,
  });

  return html`<h1>${ctx.t('education.heading')}</h1>
${university}
${school}
${courseSection}`;
}
