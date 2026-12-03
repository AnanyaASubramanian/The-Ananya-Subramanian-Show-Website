import { $$, EMAIL } from './site.js';

const unavailable = `The form is unavailable right now. Please email ${EMAIL}.`;

async function loadTurnstile() {
  const response = await fetch('/api/inquiry', { cache: 'no-store' });
  if (!response.ok) throw new Error('Inquiry service unavailable');
  const { siteKey } = await response.json();
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.addEventListener('load', resolve);
    script.addEventListener('error', reject);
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
  let widget;
  let sending = false;
  form.hidden = false;

  const clear = () => { status.textContent = ''; error.textContent = ''; };
  form.addEventListener('input', (event) => {
    event.target.setCustomValidity?.('');
    if (!sending) clear();
  });

  const reject = (input, message) => {
    input.setCustomValidity(message);
    input.reportValidity();
  };

  loadTurnstile().then((siteKey) => {
    widget = window.turnstile.render(form.querySelector('.inquiry-challenge'), {
      sitekey: siteKey, action: 'inquiry', theme: 'light', size: matchMedia('(max-width: 359px)').matches ? 'compact' : 'flexible',
      callback: (value) => { challenge = value; error.textContent = ''; },
      'expired-callback': () => { challenge = ''; },
      'error-callback': () => { challenge = ''; error.textContent = `Verification is unavailable. Reload the page or email ${EMAIL}.`; },
    });
  }).catch(() => {
    button.disabled = true;
    error.textContent = unavailable;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    clear();
    const fields = Object.fromEntries(Array.from(new FormData(form), ([name, value]) => [name, value.trim()])
      .filter(([name]) => !['cf-turnstile-response', 'trap'].includes(name)));
    const blank = Object.keys(fields).find((name) => !fields[name] && form.elements.namedItem(name).required);
    if (blank) return reject(form.elements.namedItem(blank), 'Please enter a value.');
    if (!challenge) {
      error.textContent = 'Please complete the verification, then press Send Inquiry.';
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
    } catch {
      // The server refuses an identical repeat, so trying again cannot send two emails.
      status.textContent = '';
      error.textContent = `We could not confirm that your inquiry was sent. Please press Send Inquiry again or email ${EMAIL}.`;
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = label;
      form.removeAttribute('aria-busy');
      challenge = '';
      window.turnstile.reset(widget);
      if (invalid) reject(invalid, error.textContent);
      else button.focus({ preventScroll: true });
    }
  });
}
