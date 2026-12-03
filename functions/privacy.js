import { EMAIL, SHOW_NAME } from '../assets/site.js';
import { esc } from '../assets/episodes.js';
import { renderPage } from './_lib/page.js';

export function onRequestGet() {
  return renderPage({ title: `Privacy Policy · ${SHOW_NAME}`, description: 'How The Ananya Subramanian Show handles interview email subscriptions.',
    path: '/privacy', body: `<main class="page editorial-flow" id="main">
    <h1 class="page-title">Privacy Policy</h1>
    <section class="editorial-section editorial-copy" aria-labelledby="email-privacy">
      <h2 class="h2" id="email-privacy">New interview emails</h2>
      <p>When subscriptions are available, signing up is optional. We send a confirmation email and require you to confirm before adding you to the interview mailing list.</p>
      <p>We store your email address, subscription status and relevant timestamps, including when you confirmed. We use Cloudflare for storage and abuse prevention, including short-lived rate-limit records, and Resend to deliver emails and process delivery failures and unsubscribe requests.</p>
      <p>Every interview email includes an unsubscribe link. Use it to stop receiving new interview emails. We may retain a suppression record to honor your choice and prevent further delivery. Unconfirmed links expire after 24 hours. The scheduled cleanup removes expired requests.</p>
      <p>For questions about subscriptions or requests to access or remove your information, email <a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a>.</p>
    </section></main>` });
}

export const onRequestHead = onRequestGet;
