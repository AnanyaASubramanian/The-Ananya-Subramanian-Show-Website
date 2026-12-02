/* Episode pages (server-rendered by functions/interviews/[slug].js): Play and Share. */
import { $, bindPlayButton } from './site.js';

const dataEl = $('#episode-data');
const ep = dataEl ? JSON.parse(dataEl.textContent) : null;
bindPlayButton($('#ep-play'), ep);

const share = $('#ep-share');
const status = $('#ep-share-status');
let reset;

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Older browsers: copy from a hidden text box.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
}

if (share) {
  const label = share.querySelector('.label');
  share.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    const ok = await copy(url);
    label.textContent = ok ? 'Link copied' : 'Copy failed';
    status.textContent = ok ? 'Link copied' : `Couldn't copy. The link is ${url}`;
    share.classList.toggle('copied', ok);
    clearTimeout(reset);
    reset = setTimeout(() => { label.textContent = 'Share'; status.textContent = ''; share.classList.remove('copied'); }, 2500);
  });
}
