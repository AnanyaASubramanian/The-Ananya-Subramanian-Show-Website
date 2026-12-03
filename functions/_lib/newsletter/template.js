import { episodeUrl, esc } from '../../../assets/episodes.js';
import { SHOW_NAME, SITE_URL } from '../../../assets/site.js';

export const unsubscribePlaceholder = '{{{RESEND_UNSUBSCRIBE_URL}}}';

// Escape brace sequences before Resend interprets personalization variables.
const copy = (value) => esc(value).replaceAll('{', '&#123;').replaceAll('}', '&#125;');

function safeUrl(value) {
  try {
    const url = new URL(value, SITE_URL);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}

export function emailTemplate({ label, heading, body, footer }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;background:#f5f2eb;color:#10151e;font:16px/1.6 Arial,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px">
  <tr><td style="background:#10151e;color:#f5f2eb;padding:24px">
  <img src="${SITE_URL}/assets/logo-mark.png" width="48" height="48" alt="" style="display:block;margin-bottom:10px">
  <strong style="font:24px Georgia,serif">${esc(SHOW_NAME)}</strong><br><span style="color:#d8b77b">Beyond the Scoreboard.</span>
  </td></tr><tr><td style="background:#fff;padding:26px">
  <p style="color:#73521f;margin:0;text-transform:uppercase;font-size:13px;font-weight:bold">${esc(label)}</p>
  <h1 style="font:34px/1.15 Georgia,serif;margin:10px 0 18px">${copy(heading)}</h1>
  ${body}</td></tr><tr><td style="padding:20px 24px;font-size:14px">${footer}</td></tr>
  </table></td></tr></table></body></html>`;
}

export const emailButton = (href, text) => `<p style="margin:22px 0"><a href="${esc(href)}" style="display:inline-block;background:#d8b77b;color:#10151e;padding:10px 17px;text-decoration:none;font-weight:bold;border-radius:3px">${esc(text)}</a></p>`;

export function episodeEmail(ep, env, unsubscribe = unsubscribePlaceholder) {
  const cover = safeUrl(ep.details.cover || ep.image);
  const url = SITE_URL + episodeUrl(ep);
  const description = ep.details.summary || ep.quote;
  const role = ep.details.role;
  const title = ep.title.replace(/[\r\n]+/g, ' ');
  return {
    subject: `New Episode: ${title}`,
    html: emailTemplate({
      label: 'New Episode', heading: title,
      body: `<p><strong>${copy(ep.guest)}</strong>${role ? `<br>${copy(role)}` : ''}</p>
        ${cover ? `<img src="${copy(cover)}" alt="${copy(ep.alt)}" width="548" style="display:block;width:100%;height:auto">` : ''}
        ${description ? `<p>${copy(description)}</p>` : ''}${emailButton(url, 'Watch the Interview')}
        <p>Thank you for listening and being part of the conversation.</p>`,
      footer: `<a href="${SITE_URL}/">Visit the website</a> · <a href="${esc(unsubscribe)}">Unsubscribe</a><br>
        ${esc(SHOW_NAME)}<br>${copy(env.NEWSLETTER_ADDRESS)}`,
    }),
  };
}
