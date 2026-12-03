const path = location.pathname.replace(/\/$/, '') || '/';
const track = (event, value) => {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  fetch('/analytics?' + new URLSearchParams({ event, value }), {
    method: 'POST', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer',
  }).catch(() => {});
};

track('view', path);

const hosts = {
  'youtube.com': 'YouTube', 'youtu.be': 'YouTube',
  'open.spotify.com': 'Spotify', 'podcasts.apple.com': 'Apple Podcasts',
  'instagram.com': 'Instagram', 'linkedin.com': 'LinkedIn',
};
document.addEventListener('click', (event) => {
  const href = event.target.closest('a[href]')?.href;
  if (href && !event.defaultPrevented) {
    const name = hosts[new URL(href).hostname.replace(/^www\./, '')];
    if (name) track('outbound', name);
  }
});

document.addEventListener('playing', (event) => {
  if (event.target instanceof HTMLAudioElement && path.startsWith('/interviews/')) track('audio_play', path);
}, true);
document.addEventListener('interview-video-start', () => track('video_start', path));
document.addEventListener('inquiry-sent', (event) => track('inquiry_sent', event.detail));
