const feedback = document.querySelector('#admin-status');
for (const form of document.querySelectorAll('[data-operation]')) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    feedback.textContent = 'Working…';
    const action = form.dataset.operation;
    const value = form.elements.value.value.trim();
    try {
      const response = await fetch('/api/newsletter/admin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, [action === 'test' ? 'slug' : 'id']: value }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      feedback.textContent = action === 'test' ? 'Resend accepted the test email for delivery.'
        : result.queued ? 'Draft creation is queued for the next poll.'
          : result.status ? `Provider status: ${result.status}` : 'No eligible notification was found.';
    } catch { feedback.textContent = 'The operation failed. Check the configuration and try again.'; }
    finally { button.disabled = false; }
  });
}
