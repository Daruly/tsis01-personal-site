// Contact form (FR-10, FR-11, design 7.3).
// Pure functions validate() and buildMailto() are exported for unit tests in Node.
// In a browser the module reveals the form, shows localized errors and opens a
// mailto: URL. Nothing is sent to the web server; text is set with textContent only.

export const LIMITS = Object.freeze({
  name: Object.freeze({ min: 2, max: 80 }),
  message: Object.freeze({ min: 10, max: 1000 }),
});

export const TOPICS = Object.freeze(['study', 'project', 'other']);

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
// C0 and C1 control characters except LF (U+000A).
const CONTROL_EXCEPT_LF = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g;

/** Unicode code points, so Kazakh and Russian letters count as one character each. */
export function length(value) {
  return [...value].length;
}

function wellFormed(value) {
  const text = String(value ?? '');
  return typeof text.toWellFormed === 'function' ? text.toWellFormed() : text;
}

/** Name: collapse whitespace, remove control characters, trim. */
export function normaliseName(value) {
  return wellFormed(value)
    .replace(/\s+/g, ' ')
    .replace(CONTROL_EXCEPT_LF, '')
    .trim();
}

/** Message: unify line breaks to LF, tabs to spaces, remove other control characters, trim. */
export function normaliseMessage(value) {
  return wellFormed(value)
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(CONTROL_EXCEPT_LF, '')
    .trim();
}

function checkLength(value, { min, max }) {
  if (value === '') return { code: 'required' };
  const n = length(value);
  if (n < min) return { code: 'tooShort', min };
  if (n > max) return { code: 'tooLong', max };
  return null;
}

/**
 * Validates raw form input.
 * @returns {{ valid: boolean, values: { name: string, topic: string, message: string },
 *            errors: Record<string, { code: 'required'|'tooShort'|'tooLong', min?: number, max?: number }> }}
 */
export function validate(input) {
  const values = {
    name: normaliseName(input?.name),
    topic: TOPICS.includes(input?.topic) ? input.topic : '',
    message: normaliseMessage(input?.message),
  };
  const errors = {};
  const nameError = checkLength(values.name, LIMITS.name);
  if (nameError) errors.name = nameError;
  if (!values.topic) errors.topic = { code: 'required' };
  const messageError = checkLength(values.message, LIMITS.message);
  if (messageError) errors.message = messageError;
  return { valid: Object.keys(errors).length === 0, values, errors };
}

/** Replaces {key} placeholders in one pass; replacement text is taken literally. */
export function fillTemplate(template, params) {
  return String(template).replace(/\{([a-zA-Z]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}

/**
 * Builds the mailto: URL. Subject and body are percent-encoded with
 * encodeURIComponent, so input such as "&cc=x@example.com" stays inside the body
 * and cannot add recipients or headers. `to` must be a plain address or empty.
 */
export function buildMailto({ to, subjectTemplate, signatureTemplate, topicLabel, name, message }) {
  const address = String(to ?? '');
  if (address !== '' && !EMAIL_RE.test(address)) throw new Error('Invalid recipient address');
  const subject = fillTemplate(subjectTemplate, { topic: topicLabel, name });
  const signature = fillTemplate(signatureTemplate, { name });
  const body = `${String(message).replace(/\r?\n/g, '\r\n')}\r\n\r\n${signature}`;
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Localized message for an error code from the form's data-msg-* attributes. */
export function messageFor(error, messages) {
  const template = messages[error.code] ?? '';
  return fillTemplate(template, { min: error.min ?? '', max: error.max ?? '' });
}

function init(form) {
  const messages = {
    required: form.dataset.msgRequired,
    tooShort: form.dataset.msgTooShort,
    tooLong: form.dataset.msgTooLong,
  };
  const status = form.querySelector('[role="status"]');
  const nameInput = form.elements.namedItem('name');
  const messageInput = form.elements.namedItem('message');
  const radios = [...form.querySelectorAll('input[name="topic"]')];
  const fields = {
    name: { controls: [nameInput], error: form.querySelector('#cf-name-error') },
    topic: { controls: radios, error: form.querySelector('#cf-topic-error') },
    message: { controls: [messageInput], error: form.querySelector('#cf-message-error') },
  };
  let submitted = false;

  const read = () => ({
    name: nameInput.value,
    topic: (radios.find((r) => r.checked) || {}).value,
    message: messageInput.value,
  });

  function show(result) {
    for (const [key, field] of Object.entries(fields)) {
      const error = result.errors[key];
      field.error.textContent = error ? messageFor(error, messages) : '';
      for (const control of field.controls) {
        if (error) control.setAttribute('aria-invalid', 'true');
        else control.removeAttribute('aria-invalid');
      }
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted = true;
    const result = validate(read());
    show(result);
    if (!result.valid) {
      status.textContent = form.dataset.msgFixErrors;
      const first = Object.keys(fields).find((key) => result.errors[key]);
      fields[first].controls[0].focus();
      return;
    }
    const topicRadio = radios.find((r) => r.value === result.values.topic);
    const url = buildMailto({
      to: form.dataset.to,
      subjectTemplate: form.dataset.subject,
      signatureTemplate: form.dataset.signature,
      topicLabel: topicRadio ? topicRadio.dataset.label : result.values.topic,
      name: result.values.name,
      message: result.values.message,
    });
    status.textContent = form.dataset.msgOpened;
    window.location.href = url;
  });

  // After the first submit, fields re-validate while the visitor corrects them.
  form.addEventListener('input', () => {
    if (submitted) show(validate(read()));
  });

  form.hidden = false;
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('contact-form');
  if (form) init(form);
}
