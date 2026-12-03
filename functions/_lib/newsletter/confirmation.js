import { resend, sender } from './common.js';
import { emailButton, emailTemplate } from './template.js';

export function sendConfirmation(env, email, secret, hash) {
  return resend(env, '/emails', 'POST', {
    from: sender(env), to: [email], subject: 'Confirm your interview email subscription',
    html: emailTemplate({ label: 'Stay in the Conversation', heading: 'Confirm your subscription',
      body: '<p>Confirm that you’d like to hear when a new interview goes live.</p>' +
        emailButton(`${env.NEWSLETTER_ORIGIN}/api/newsletter/confirm?t=${secret}`, 'Confirm subscription'),
      footer: 'You can ignore this email if you did not request it.' }),
  }, `newsletter-confirm-${hash}`);
}
