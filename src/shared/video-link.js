// Reads a YouTube video link (or a bare video ID) that a user pastes: the video ID and
// the time code (?t=, &start=, #t=) in seconds. Anything else gives null.
(() => {
  'use strict';
  const ID = /^[\w-]{11}$/;
  const HOSTS = /^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/;

  function seconds(value) {
    if (!value) return 0;
    if (/^\d+(?:\.\d+)?s?$/.test(value)) return Number.parseFloat(value);
    const parts = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if (!parts || !parts[0]) return 0;
    return Number(parts[1] ?? 0) * 3600 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0);
  }

  function parseVideoLink(text) {
    const value = String(text ?? '').trim();
    if (ID.test(value)) return { id: value, start: 0 };
    let url;
    try { url = new URL(/^[a-z][\w+.-]*:/i.test(value) ? value : 'https://' + value); } catch { return null; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    let id = null;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (HOSTS.test(host)) {
      const [, first, second] = url.pathname.split('/');
      id = first === 'watch' ? url.searchParams.get('v')
        : ['shorts', 'live', 'embed', 'v'].includes(first) ? second : null;
    }
    if (!id || !ID.test(id)) return null;
    const hash = url.hash.match(/[#&]t=([^&]*)/)?.[1];
    return { id, start: seconds(url.searchParams.get('t') ?? url.searchParams.get('start') ?? hash) };
  }

  globalThis.bilingualVideoLink = { parseVideoLink };
})();
