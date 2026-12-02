// Contact: address and GitHub (FR-11), mailto form (FR-10, design 7.3), privacy statement (FR-12).

// Topics and length limits come from the script that validates the form, so the markup
// and the validation cannot drift apart.
import { LIMITS, TOPICS } from '../../assets/js/contact.js';
import { classes, displayUrl, externalLink, icon, ledger } from '../components.mjs';
import { html } from '../html.mjs';

/**
 * Form markup; hidden until assets/js/contact.js reveals it. Messages travel in data-*.
 * data-to is empty when C-25 has no address; the script then shows notConfigured
 * instead of opening the mail program.
 */
function contactForm(ctx, email) {
  const topics = TOPICS.map(
    (value) => html`<div class="choice">
<input type="radio" id="cf-topic-${value}" name="topic" value="${value}" required data-label="${ctx.plain(`form.topic.options.${value}`)}">
<label for="cf-topic-${value}">${ctx.t(`form.topic.options.${value}`)}</label>
</div>`,
  );
  return html`<form id="contact-form" class="contact-form" hidden novalidate
 data-to="${email ?? ''}"
 data-subject="${ctx.plain('form.mail.subject')}"
 data-signature="${ctx.plain('form.mail.signature')}"
 data-msg-required="${ctx.plain('form.validation.required')}"
 data-msg-too-short="${ctx.plain('form.validation.tooShort')}"
 data-msg-too-long="${ctx.plain('form.validation.tooLong')}"
 data-msg-fix-errors="${ctx.plain('form.validation.fixErrors')}"
 data-msg-opened="${ctx.plain('form.status.opened', { email: email ?? 'C-25' })}"
 data-msg-not-configured="${ctx.plain('form.status.notConfigured')}">
<div class="field">
<label for="cf-name">${ctx.t('form.name.label')}</label>
<p class="hint" id="cf-name-hint">${ctx.t('form.name.hint')}</p>
<input id="cf-name" name="name" type="text" autocomplete="name" maxlength="${LIMITS.name.max}" required aria-describedby="cf-name-hint cf-name-error">
<p class="field-error" id="cf-name-error"></p>
</div>
<fieldset class="field" aria-describedby="cf-topic-error">
<legend>${ctx.t('form.topic.label')}</legend>
${topics}
<p class="field-error" id="cf-topic-error"></p>
</fieldset>
<div class="field">
<label for="cf-message">${ctx.t('form.message.label')}</label>
<p class="hint" id="cf-message-hint">${ctx.t('form.message.hint')}</p>
<textarea id="cf-message" name="message" rows="8" maxlength="${LIMITS.message.max}" required aria-describedby="cf-message-hint cf-message-error"></textarea>
<p class="field-error" id="cf-message-error"></p>
</div>
<div class="form-actions">
<button type="submit" class="button button-primary">${ctx.t('form.submit')}</button>
</div>
<p class="form-status" id="cf-status" role="status"></p>
</form>`;
}

function formatDate(iso, lang) {
  return new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export function renderContact(ctx, env) {
  const { profile } = env;
  let email = null;

  const emailItem = ctx.block('contact.email', (mark) => {
    email = ctx.fact('C-25').values.email ?? null;
    const address = email
      ? html`<a href="mailto:${email}">${email}</a>`
      : html`<span class="fact-gap">C-25</span>`;
    return html`<li${classes('contact-item', mark.cls)}>${mark.label}
<span class="contact-label">${icon('mail')}${ctx.t('contact.email.label')}</span>
<span class="contact-value">${address}</span>
<span class="hint">${ctx.t('form.status.noClient')}</span>
</li>`;
  });

  const githubItem = ctx.block('contact.github', (mark) => {
    const { github } = ctx.fact('C-26').values;
    return html`<li${classes('contact-item', mark.cls)}>${mark.label}
<span class="contact-label">${ctx.t('contact.github.label')}</span>
<span class="contact-value">${externalLink(ctx, github, displayUrl(github))}</span>
</li>`;
  });

  const form = ctx.block('form', (mark) =>
    ledger({
      id: 'write',
      title: ctx.t('form.heading'),
      mark,
      body: html`<p>${ctx.t('form.note')}</p>
${contactForm(ctx, email)}`,
    }),
  );

  const privacy = ctx.block('privacy', (mark) =>
    ledger({
      id: 'privacy',
      title: ctx.t('privacy.heading'),
      mark,
      body: html`<ul class="plain-list">${ctx.items('privacy.items').map((item) => html`<li>${item}</li>`)}</ul>
<p>${externalLink(ctx, profile.site.hostPrivacyPolicy, ctx.t('privacy.hostPolicy'))}</p>
<p class="meta-text">${ctx.t('privacy.updated', { date: formatDate(profile.site.lastUpdated, ctx.lang) })}</p>`,
    }),
  );

  return html`<h1>${ctx.t('contact.heading')}</h1>
<p class="lead">${ctx.t('contact.intro')}</p>
<ul class="contact-list">
${emailItem}
${githubItem}
</ul>
${form}
${privacy}`;
}
