// Contact-form rules and email. The field names match the labels in
// be-a-guest.html, work-with-me.html and suggest-a-guest.js. Update both when a form changes.
import { EMAIL, SHOW_NAME } from '../../assets/site.js';
import { esc } from '../../assets/episodes.js';
import { confirmedGuests } from '../../assets/editorial.js';
import { emailAddress } from './newsletter/common.js';
import { emailTemplate } from './newsletter/template.js';

const FROM = `${SHOW_NAME} <inquiries@updates.theananyashow.com>`;

export const suggestionKinds = ['A guest', 'An interview topic', 'A guest and a topic'];

const forms = {
  Guest: {
    page: 'Be a Guest',
    fields: [
      { name: 'Full name' },
      { name: 'Email', type: 'email' },
      { name: 'Athlete or guest name' },
      { name: 'Sport' },
      { name: 'Organization or team', optional: true },
      { name: 'Professional role' },
      { name: 'Social media or website', optional: true },
      { name: 'I am reaching out as', options: ['Athlete', 'Coach', 'Other sporting professional', 'Agent', 'PR or media representative',
        'Team representative', 'League representative', 'Sports organization representative', 'Other representative'] },
      { name: 'Introduction or proposed interview topic', type: 'long' },
    ],
  },
  Partnership: {
    page: 'Work With Me',
    fields: [
      { name: 'Full name' },
      { name: 'Organization' },
      { name: 'Email', type: 'email' },
      { name: 'Website', type: 'url', optional: true },
      { name: 'Partnership type', options: ['Show sponsorship', 'Sports media collaboration', 'Hosting and presenting', 'Studio partnership', 'Other'] },
      { name: 'Message', type: 'long' },
    ],
  },
  Suggestion: {
    page: 'Suggest a Guest',
    fields: [
      { name: 'Full name' },
      { name: 'Email', type: 'email' },
      { name: 'I would like to suggest', options: suggestionKinds },
      { name: 'Athlete or sporting professional', optional: true },
      { name: 'Sport or profession', optional: true },
      { name: 'Public link', type: 'url', optional: true },
      { name: 'Suggestion', type: 'long' },
    ],
  },
  Question: {
    page: 'Suggest a Guest',
    fields: [
      { name: 'Full name' },
      { name: 'Email', type: 'email' },
      // Read on each request, so a guest whose interview date has passed is refused.
      { name: 'Confirmed guest', get options() { return confirmedGuests().map(({ title }) => title); } },
      { name: 'Question', type: 'long' },
    ],
  },
};

function webAddress(value) {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
}

function problem({ name, type, options, optional }, value) {
  if (!value) return optional ? '' : `${name} is required.`;
  if (value.length > (type === 'long' ? 1200 : 140)) return `${name} is too long.`;
  if (type === 'email' && !emailAddress(value)) return 'Enter a valid email address.';
  if (type === 'url' && !webAddress(value)) return 'Enter a full web address, starting with https://.';
  if (options && !options.includes(value)) return 'Select an option.';
  return '';
}

// Returns { inquiry } with clean values, or { message, field } for the first problem.
export function validateInquiry(data) {
  const form = typeof data?.type === 'string' && Object.hasOwn(forms, data.type) ? forms[data.type] : null;
  const submitted = data?.fields;
  if (!form || !submitted || typeof submitted !== 'object' || Array.isArray(submitted) ||
      Object.keys(submitted).some((key) => !form.fields.some(({ name }) => name === key))) {
    return { message: 'Check your details and try again.' };
  }
  const values = [];
  for (const field of form.fields) {
    const raw = Object.hasOwn(submitted, field.name) ? submitted[field.name] : '';
    if (typeof raw !== 'string') return { message: 'Check your details and try again.' };
    // Single-line values reach the subject and Reply-To, so they cannot carry line breaks.
    // Direction overrides can disguise text, so they are removed everywhere.
    const plain = raw.replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
    const value = (field.type === 'long'
      ? plain.replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n\t]/gu, '')
      : plain.replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')).trim();
    const message = problem(field, value);
    if (message) return { message, field: field.name };
    if (value) values.push([field.name, value]);
  }
  return { inquiry: { type: data.type, page: form.page, values } };
}

// The same inquiry always produces the same email, which lets Resend's
// idempotency key absorb repeats. Keep timestamps and random values out of it.
export function inquiryEmail({ type, page, values }) {
  const { 'Full name': name, Email: email } = Object.fromEntries(values);
  const rows = values.map(([label, value]) => `<tr><td style="padding:12px 0;border-bottom:1px solid #d9d3c7">
    <span style="display:block;color:#414c5c;font-size:13px;font-weight:bold">${esc(label)}</span>
    <span style="overflow-wrap:anywhere">${esc(value).replaceAll('\n', '<br>')}</span></td></tr>`).join('');
  const source = `Sent from the ${page} form on theananyashow.com.`;
  return {
    from: FROM,
    to: [EMAIL],
    reply_to: email,
    subject: `${type} inquiry from ${name}`,
    html: emailTemplate({
      label: `${type} inquiry`, heading: name,
      body: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>`,
      footer: `${source}<br>Reply to this email to write to ${esc(name)} at ${esc(email)}.`,
    }),
    text: [`${type} inquiry`, ...values.map(([label, value]) => `${label}:\n${value}`),
      `${source}\nReply to this email to write to ${name} at ${email}.`].join('\n\n'),
  };
}
