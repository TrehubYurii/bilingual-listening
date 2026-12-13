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

  // ---------- Search ----------
  const RENDERERS = ['videoRenderer', 'compactVideoRenderer', 'videoWithContextRenderer', 'gridVideoRenderer'];
  const text = value => typeof value?.simpleText === 'string' ? value.simpleText
    : Array.isArray(value?.runs) ? value.runs.map(run => run?.text ?? '').join('') : '';

  function thumbnail(item) {
    const list = item.thumbnail?.thumbnails;
    let url = Array.isArray(list) && list.length ? String(list.at(-1)?.url ?? '') : '';
    if (url.startsWith('//')) url = 'https:' + url;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' && /(^|\.)(ytimg|ggpht|googleusercontent)\.com$/.test(parsed.hostname) ? parsed.href : '';
    } catch {
      return '';
    }
  }

  // Videos in a YouTube search answer (www or m. layout), in order, without repeats.
  function searchResults(data, limit = 12) {
    const out = [];
    const seen = new Set();
    const stack = [data];
    let steps = 0;
    while (stack.length && out.length < limit && steps++ < 200000) {
      const node = stack.pop();
      if (!node || typeof node !== 'object') continue;
      if (Array.isArray(node)) {
        for (let i = node.length - 1; i >= 0; i--) stack.push(node[i]);
        continue;
      }
      const keys = Object.keys(node);
      for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i];
        const item = node[key];
        if (RENDERERS.includes(key) && typeof item?.videoId === 'string' && ID.test(item.videoId)) {
          if (seen.has(item.videoId)) continue;
          seen.add(item.videoId);
          const title = text(item.title) || text(item.headline);
          if (!title) continue;
          out.push({ id: item.videoId, title, channel: text(item.ownerText) || text(item.shortBylineText) || text(item.longBylineText),
            length: text(item.lengthText), thumbnail: thumbnail(item) });
        } else {
          stack.push(item);
        }
      }
    }
    // The stack visits keys in reverse; restore document order.
    return out;
  }

  // The data a results page embeds: "var ytInitialData = {...};" (www) or a string with
  // \xHH escapes (m.).
  function initialDataFromHtml(html) {
    const source = String(html ?? '');
    const plain = source.match(/ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s);
    try {
      if (plain) return JSON.parse(plain[1]);
      const quoted = source.match(/ytInitialData\s*=\s*'((?:[^'\\]|\\.)*)'/s);
      if (quoted) return JSON.parse(quoted[1].replace(/\\x([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/\\(.)/g, '$1'));
    } catch { /* Not the expected page. */ }
    return null;
  }

  globalThis.bilingualVideoLink = { parseVideoLink, searchResults, initialDataFromHtml };
})();
