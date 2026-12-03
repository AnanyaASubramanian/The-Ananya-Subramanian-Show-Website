import { EMAIL, SHOW_NAME } from '../assets/site.js';
import { esc } from '../assets/episodes.js';
import { renderPage } from './_lib/page.js';

export function onRequestGet() {
  return renderPage({ title: `Privacy Policy · ${SHOW_NAME}`, description: 'How The Ananya Subramanian Show handles inquiries and interview email subscriptions.',
    path: '/privacy', body: `<main class="page editorial-flow" id="main">
    <h1 class="page-title">Privacy Policy</h1>
    <section class="editorial-section editorial-copy" aria-labelledby="inquiry-privacy">
      <h2 class="h2" id="inquiry-privacy">Guest and partnership inquiries</h2>
      <p>When you send an inquiry, we receive the details you enter in the form, including your name, email address and message. We use them only to consider and respond to your inquiry. Sending one does not add you to the interview mailing list, and we do not sell your details.</p>
      <p><strong>Cloudflare</strong> hosts this website and processes your inquiry and IP address as the form is submitted. Its Turnstile service checks that the form is being used by a person, using information about your browser and device. See the <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Turnstile privacy information</a>.</p>
      <p><strong>Resend</strong> delivers your inquiry to our Gmail inbox. It keeps the email and its delivery records for 30 days and processes data in the United States. See the <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener">Resend privacy policy</a>.</p>
      <p>The website’s database does not store your name, email address, message or IP address. To limit spam, it keeps coded fingerprints of your IP address, email address and inquiry that cannot be read back without a private key. They expire after about an hour and are then cleared by the site’s next cleanup. A date and delivery status, which do not identify you, remain until a cleanup after the month ends so we can count emails sent.</p>
      <p>Your inquiry stays in our inbox until we delete it. You can ask us to delete it at any time using the address below.</p>
    </section>
    <section class="editorial-section editorial-copy" aria-labelledby="email-privacy">
      <h2 class="h2" id="email-privacy">New interview emails</h2>
      <p>When subscriptions are available, signing up is optional. We send a confirmation email and require you to confirm before adding you to the interview mailing list.</p>
      <p>We store your email address, subscription status and relevant timestamps, including when you confirmed. We use Cloudflare for storage and abuse prevention, including short-lived rate-limit records, and Resend to deliver emails and process delivery failures and unsubscribe requests.</p>
      <p>Every interview email includes an unsubscribe link. Use it to stop receiving new interview emails. We may retain a suppression record to honor your choice and prevent further delivery. Unconfirmed links expire after 24 hours. The scheduled cleanup removes expired requests.</p>
      <p>For questions about your privacy or requests to access or remove your information, email <a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a>.</p>
    </section></main>` });
}

export const onRequestHead = onRequestGet;
