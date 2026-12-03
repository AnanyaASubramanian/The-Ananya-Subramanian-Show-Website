const section = document.querySelector('#episode-subscription');
const form = section.querySelector('form');
const button = form.querySelector('button');
const status = document.querySelector('#subscription-status');
const error = document.querySelector('#subscription-error');
let challenge = '';
let widget;

async function initialize() {
  const response = await fetch('/api/newsletter', { cache: 'no-store' });
  if (!response.ok) return;
  const { siteKey } = await response.json();
  if (!siteKey) return;
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.addEventListener('load', () => {
    window.turnstile.ready(() => {
      widget = window.turnstile.render('#subscription-challenge', {
        sitekey: siteKey, action: 'subscribe', theme: 'dark', size: matchMedia('(max-width: 359px)').matches ? 'compact' : 'flexible',
        callback: (value) => { challenge = value; },
        'expired-callback': () => { challenge = ''; },
        'error-callback': () => { challenge = ''; error.textContent = 'Verification is unavailable. Please reload and try again.'; },
      });
      section.hidden = false;
    });
  });
  document.head.append(script);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  status.textContent = '';
  error.textContent = '';
  if (!challenge) {
    error.textContent = 'Complete the verification before subscribing.';
    return;
  }
  button.disabled = true;
  status.textContent = 'Submitting…';
  try {
    const response = await fetch('/api/newsletter', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.elements.email.value.trim(), consent: form.elements.consent.checked, challenge }),
    });
    const { message } = await response.json();
    if (!response.ok) throw new Error(message || 'Try again in a moment.');
    status.textContent = message;
    form.reset();
  } catch (problem) {
    status.textContent = '';
    error.textContent = problem.message || 'Try again in a moment.';
  } finally {
    button.disabled = false;
    challenge = '';
    window.turnstile.reset(widget);
  }
});

initialize().catch(() => { /* The form stays hidden when its backend is unavailable. */ });
