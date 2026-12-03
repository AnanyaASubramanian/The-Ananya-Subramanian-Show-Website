import { esc } from '../../../assets/episodes.js';
import { headers } from './common.js';

export function dashboard({ subscribers, notifications, delivery, quotaAlerts, usage }) {
  const list = (rows, name) => rows.length ? `<ul>${rows.map((row) => `<li>${esc(row[name])} · ${row.count}</li>`).join('')}</ul>` : '<p>None recorded.</p>';
  const usageRows = usage ? [
    ['Resend account contacts', usage.contacts], ['Daily email usage', usage.daily],
    ['Monthly email usage', usage.monthly], ['Broadcasts', usage.broadcasts],
  ] : [];
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Interview Email Administration</title><link rel="stylesheet" href="/assets/site.css">
    <main class="page editorial-flow"><h1 class="page-title">Interview Email Administration</h1>
    <section class="editorial-section editorial-copy"><h2 class="h2">Subscribers</h2>${list(subscribers, 'status')}</section>
    <section class="editorial-section editorial-copy"><h2 class="h2">Resend usage</h2>
      ${usage ? `<p>${usage.segmentContacts} segment contacts · ${usage.segmentActive} active</p>
        <ul>${usageRows.map(([label, values]) => `<li>${label} · ${values.used} of ${values.limit ?? 'unlimited'}</li>`).join('')}</ul>`
        : '<p>No usage check has run yet.</p>'}
      <h3>Private threshold alerts</h3>
      ${quotaAlerts.length ? `<ul>${quotaAlerts.map((row) => `<li>${row.threshold} contacts · ${esc(row.status)}</li>`).join('')}</ul>` : '<p>None recorded.</p>'}</section>
    <section class="editorial-section editorial-copy"><h2 class="h2">Delivery events</h2>${list(delivery, 'event_type')}</section>
    <section class="editorial-section editorial-copy"><h2 class="h2">Notification history</h2>${notifications.length
      ? `<ul>${notifications.map(({ title, status, interview_id }) => `<li><strong>${esc(title)}</strong> · ${esc(status)}<br><code>${esc(interview_id)}</code></li>`).join('')}</ul>`
      : '<p>None recorded.</p>'}</section>
    <section class="editorial-section editorial-copy"><h2 class="h2">Preview or test an interview email</h2>
      <form method="get"><label class="field">Interview slug<input name="preview" required></label>
        <button type="submit" class="btn btn--outline">Open preview</button></form>
      <form data-operation="test"><label class="field">Interview slug<input name="value" required></label>
        <button type="submit" class="btn btn--outline">Send to configured test address</button></form>
    </section>
    <section class="editorial-section editorial-copy"><h2 class="h2">Notification recovery</h2>
      <form data-operation="retry"><label class="field">Interview ID<input name="value" required></label>
        <button type="submit" class="btn btn--outline">Retry draft creation</button></form>
      <form data-operation="reconcile"><label class="field">Interview ID<input name="value" required></label>
        <button type="submit" class="btn btn--outline">Check provider status</button></form>
      <p id="admin-status" role="status"></p>
    </section>
    </main><script type="module" src="/assets/newsletter-admin.js"></script></html>`, {
    headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" },
  });
}
