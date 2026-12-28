import { $$, EMAIL } from './site.js';

const unavailable = `The form is unavailable right now. Please email ${EMAIL}.`;

let turnstile; // One script and one status check, however many forms the page has.
const loadTurnstile = () => (turnstile ??= requestTurnstile());

async function requestTurnstile() {
  const response = await fetch('/api/inquiry', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Inquiry service returned HTTP ${response.status}`);
  const { siteKey } = await response.json();
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.addEventListener('load', resolve);
    script.addEventListener('error', () => reject(new Error('Turnstile script did not load')));
    document.head.append(script);
  });
  return siteKey;
}

for (const form of $$('[data-inquiry]')) {
  const button = form.querySelector('[type="submit"]');
  const status = form.querySelector('[role="status"]');
  const error = form.querySelector('[role="alert"]');
  const label = button.textContent;
  let challenge = '';
  let blocked = ''; // Why the form cannot send, when verification is not available.
  let widget;
  let sending = false;
  form.hidden = false;
  form.noValidate = true; // Errors are shown on the page instead of in browser pop-ups.

  const clear = () => { status.textContent = ''; error.textContent = ''; };
  form.addEventListener('input', (event) => {
    showFieldError(event.target, '');
    if (!sending && !blocked) clear();
  });

  function showFieldError(input, message) {
    let note = input.parentElement.querySelector('.inquiry-status');
    if (!note && !message) return;
    if (!note) {
      note = document.createElement('span');
      note.className = 'inquiry-status inquiry-status--error';
      note.id = `inquiry-error-${Array.from(form.elements).indexOf(input)}`;
      note.setAttribute('aria-hidden', 'true'); // Read through aria-describedby, not as part of the label.
      input.after(note);
      input.setAttribute('aria-describedby', note.id);
    }
    note.textContent = message;
    input.setAttribute('aria-invalid', String(Boolean(message)));
  }

  // Centered, because the sticky header would cover a field at the top of the screen.
  function focusField(input) {
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center' });
  }

  function validate() {
    let first;
    for (const input of form.querySelectorAll('.field input, .field select, .field textarea')) {
      const blank = input.required && !input.value.trim();
      const message = blank ? (input.matches('select') ? 'Please select an option.' : 'Please enter a value.') : input.validationMessage;
      showFieldError(input, message);
      if (message) first ||= input;
    }
    if (first) {
      error.textContent = 'Your inquiry has not been sent. Please correct the marked fields.';
      focusField(first);
    }
    return !first;
  }

  function block(message, reason) {
    console.error('Inquiry form:', reason);
    challenge = '';
    blocked = message;
    error.textContent = message;
  }

  loadTurnstile().then((siteKey) => {
    widget = window.turnstile.render(form.querySelector('.inquiry-challenge'), {
      sitekey: siteKey, action: 'inquiry', theme: 'light', size: matchMedia('(max-width: 359px)').matches ? 'compact' : 'flexible',
      callback: (value) => { challenge = value; blocked = ''; error.textContent = ''; },
      'expired-callback': () => { challenge = ''; },
      'timeout-callback': () => { challenge = ''; error.textContent = 'The verification timed out. Please complete it again.'; },
      'unsupported-callback': () => block(`This browser does not support the verification. Please email ${EMAIL}.`, 'Turnstile unsupported'),
      'error-callback': (code) => {
        block(`Verification is unavailable. Reload the page or email ${EMAIL}.`, `Turnstile error ${code}`);
        return true;
      },
    });
  }).catch((problem) => block(unavailable, problem));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    clear();
    const fields = Object.fromEntries(Array.from(new FormData(form), ([name, value]) => [name, value.trim()])
      .filter(([name]) => !['cf-turnstile-response', 'trap'].includes(name)));
    if (!validate()) return;
    if (!challenge) {
      error.textContent = blocked || (widget === undefined ? `The verification is still loading. Please wait a moment, then press ${label}.`
        : `Please complete the verification above, then press ${label}.`);
      return;
    }

    sending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = 'Sending your inquiry…';
    form.setAttribute('aria-busy', 'true');
    let invalid;
    try {
      const response = await fetch('/api/inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: form.dataset.inquiry, fields, challenge, trap: form.elements.namedItem('trap').value }),
        signal: AbortSignal.timeout(30000),
      });
      const result = await response.json();
      if (response.ok) {
        form.reset();
        status.textContent = result.message;
        document.dispatchEvent(new CustomEvent('inquiry-sent', { detail: form.dataset.inquiry }));
      } else {
        status.textContent = '';
        error.textContent = result.message || unavailable;
        invalid = result.field && form.elements.namedItem(result.field);
      }
    } catch (problem) {
      console.error('Inquiry form:', problem);
      // The server refuses an identical repeat, so trying again cannot send two emails.
      status.textContent = '';
      error.textContent = `We could not confirm that your inquiry was sent. Please press ${label} again or email ${EMAIL}.`;
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = label;
      form.removeAttribute('aria-busy');
      challenge = '';
      window.turnstile.reset(widget);
      if (invalid) {
        showFieldError(invalid, error.textContent);
        focusField(invalid);
      } else button.focus({ preventScroll: true });
    }
  });
}
