import { $$, mailto } from './site.js';

for (const form of $$('[data-inquiry]')) {
  const status = form.querySelector('[role="status"]');
  const retry = form.querySelector('.copy-inquiry');
  form.hidden = false;

  form.addEventListener('input', () => {
    status.textContent = '';
    retry.hidden = true;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = Array.from(new FormData(form), ([label, value]) => [label, value.trim()]);
    const invalid = fields.find(([label, value]) => !value && form.elements.namedItem(label).required);
    if (invalid) {
      const input = form.elements.namedItem(invalid[0]);
      input.setCustomValidity('Please enter a value.');
      input.reportValidity();
      input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
      return;
    }

    const body = fields.filter(([, value]) => value).map(([label, value]) => label + ': ' + value).join('\r\n\r\n');
    retry.href = mailto(form.dataset.inquiry + ' inquiry') + '&body=' + encodeURIComponent(body);
    retry.hidden = false;
    status.textContent = 'Your draft is ready. Send it from your email app to complete the inquiry.';
    document.dispatchEvent(new CustomEvent('inquiry-draft', { detail: form.dataset.inquiry }));
    location.href = retry.href;
  });
}
