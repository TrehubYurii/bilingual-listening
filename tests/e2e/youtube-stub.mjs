// A minimal stand-in for a YouTube watch page: a player element with the methods the
// extension calls, a short audio file and two subtitle tracks. No real YouTube traffic.
export const VIDEO_ID = 'abcdefghijk';
export const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
export const MOBILE_WATCH_URL = `https://m.youtube.com/watch?v=${VIDEO_ID}`;
// The mobile site without the list under the player, as while it is still loading.
export const MOBILE_BARE_URL = `https://m.youtube.com/watch?v=${VIDEO_ID}&bare=1`;
// Another video, for the second track from a different YouTube page: one German track
// and a longer file (40 s instead of 20 s).
export const OTHER_ID = 'zyxwvutsrqp';

const desktopBody = `<div id="movie_player"><video class="html5-main-video" src="/media.wav" loop></video></div><div id="below"></div>`;
// m.youtube.com: the player sits in #player-container-id, the rest of the page in ytm-* elements.
const mobileBody = bare => `<ytm-app><ytm-watch><div id="player-container-id" class="player-container">
<div id="movie_player" class="html5-video-player"><video class="html5-main-video" src="/media.wav" loop style="width:100%"></video></div></div>
${bare ? '' : '<ytm-single-column-watch-next-results-renderer><div class="slim-video-information">Stub video</div></ytm-single-column-watch-next-results-renderer>'}
</ytm-watch></ytm-app>`;

const html = (body, id = VIDEO_ID) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stub video - YouTube</title></head><body>
${body}
<script nonce="stub">
const player = document.getElementById('movie_player');
const videoId = '${id}';
const other = videoId === '${OTHER_ID}';
// "single=1": the main video has only one audio track.
const tracks = other ? [{id: 'de.2', name: 'Deutsch (original)', isOriginal: true}]
  : top.location.search.includes('single=1') ? [{id: 'en.4', name: 'English (original)', isOriginal: true}]
  : [{id: 'en.4', name: 'English (original)', isOriginal: true}, {id: 'uk.3', name: 'Ukrainian'}];
let current = tracks[0];
let captionTrack = null;
let volume = 100;
// "cued=1" on the watch page: the hidden helper player stays cued, with no media and no
// tracks, until playVideo() is called while the top page handles a click, as Firefox
// for Android does with the embedded player.
const video = player.querySelector('video');
if (other) video.src = '/media-long.wav';
let cued = window !== top && top.location.search.includes('cued=1');
if (cued) video.removeAttribute('src');
// "noembed=1": the owner disabled embedding, so the embedded player shows error 152.
const refused = window !== top && location.pathname.startsWith('/embed/') && top.location.search.includes('noembed=1');
if (refused) {
  video.removeAttribute('src');
  const error = document.createElement('div');
  error.className = 'ytp-error';
  error.textContent = 'Video unavailable. Error code: 152 - 4';
  player.append(error);
}
// "forbidden=1": as reported from a Mac, YouTube answers every media request of the hidden
// player with 403. The player lists its tracks and keeps buffering, retrying the request.
const forbidden = window !== top && top.location.search.includes('forbidden=1');
if (forbidden) {
  video.removeAttribute('src');
  const retry = () => fetch('/videoplayback?itag=18&expire=1').catch(() => {});
  retry();
  setInterval(retry, 700);
}
// "autoplay=1": like a real watch page, the hidden helper starts playing by itself.
if (window !== top && top.location.search.includes('autoplay=1')) video.autoplay = true;
// "ad=1": the hidden helper first plays a 3-second ad, then the video from its start.
if (window !== top && top.location.search.includes('ad=1')) {
  player.classList.add('ad-showing');
  const end = () => {
    if (video.currentTime < 3) return;
    video.removeEventListener('timeupdate', end);
    player.classList.remove('ad-showing');
    video.currentTime = 0;
  };
  video.addEventListener('timeupdate', end);
}
Object.assign(player, {
  getAvailableAudioTracks: () => cued || refused ? [] : tracks, getAudioTrack: () => current, setAudioTrack: track => { current = track; },
  getPlayerState: () => refused ? -1 : cued ? 5 : forbidden ? 3 : video.paused ? 2 : 1,
  mute() { video.muted = true; },
  // Measured on the real player (2026-12-13): unMute() raises a volume below 5 to 5, even
  // when the player is not muted; setVolume() alone goes down to 0.
  unMute() { video.muted = false; if (volume < 5) volume = 5; },
  playVideo() {
    if (cued && top.event?.type !== 'click') return;
    if (refused || forbidden) return;
    if (cued) { cued = false; video.src = other ? '/media-long.wav' : '/media.wav'; }
    return video.play();
  },
  getVideoData: () => ({video_id: videoId, title: other ? 'Other stub video' : 'Stub video', author: 'Stub channel'}),
  getDuration: () => video.duration,
  getPlayerResponse: () => ({videoDetails: {videoId}, playabilityStatus: {status: refused ? 'UNPLAYABLE' : 'OK'}, captions: {playerCaptionsTracklistRenderer: {captionTracks: [
    {baseUrl: '/api/timedtext?v=${VIDEO_ID}&lang=en', languageCode: 'en'},
    {baseUrl: '/api/timedtext?v=${VIDEO_ID}&lang=uk', languageCode: 'uk'}]}}}),
  isMuted: () => video.muted, getVolume: () => volume, setVolume(level) { volume = Math.max(0, Math.min(100, Math.round(level))); },
  // Like the mobile player, it reports a default (unservable) track while captions are off.
  getOption: (module, option) => module === 'captions' && option === 'track'
    ? captionTrack ?? {languageCode: 'en', kind: 'asr', is_servable: false} : null,
  isSubtitlesOn: () => Boolean(captionTrack),
  setOption(module, option, value) {
    if (module !== 'captions' || option !== 'track') return;
    captionTrack = value?.languageCode ? value : null;
    // The real player requests its subtitles with a proof-of-origin token.
    if (captionTrack) fetch('/api/timedtext?v=${VIDEO_ID}&lang=' + captionTrack.languageCode + '&pot=stub-token&c=MWEB&fmt=json3');
  },
  loadModule() {}, unloadModule() {},
  seekTo: time => { video.currentTime = time; },
  pauseVideo: () => video.pause()
});
// YouTube's own keyboard shortcuts: up and down change the volume by 5 % and left and
// right seek by 5 s, unless the key is typed into a text field or a slider. The page sees
// a key pressed inside a shadow root as pressed on the shadow host.
document.addEventListener('keydown', event => {
  const target = event.target;
  if (target.closest?.('input, textarea, select, [contenteditable]')) return;
  const keys = { ArrowUp: () => player.setVolume(volume + 5), ArrowDown: () => player.setVolume(volume - 5),
    ArrowRight: () => { window.__youtubeSeeks = (window.__youtubeSeeks || 0) + 1; video.currentTime += 5; },
    ArrowLeft: () => { window.__youtubeSeeks = (window.__youtubeSeeks || 0) + 1; video.currentTime -= 5; } };
  if (!keys[event.key]) return;
  keys[event.key]();
  event.preventDefault();
});
</script></body></html>`;

// YouTube serves its pages with a strict CSP and Trusted Types; the stub does too.
const csp = "script-src 'nonce-stub' 'strict-dynamic' 'unsafe-eval'; require-trusted-types-for 'script'; object-src 'none'; base-uri 'self'";

export function wav(seconds = 20, rate = 44100) {
  const samples = seconds * rate;
  const data = Buffer.alloc(44 + samples * 4);
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples * 4, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(samples * 4, 40);
  for (let i = 0; i < samples; i++) {
    const value = Math.round(Math.sin(2 * Math.PI * 440 * i / rate) * 8000);
    data.writeInt16LE(value, 44 + i * 4);
    data.writeInt16LE(value, 46 + i * 4);
  }
  return data;
}

// Set requirePot to answer subtitle requests without a "pot" token with an empty body,
// as YouTube now does.
let longWav, shortWav;
export const stubOptions = { requirePot: false };

// Media answers byte ranges, as YouTube's servers do, so that the players can seek.
function media(data, range) {
  const headers = { 'content-type': 'audio/wav', 'accept-ranges': 'bytes' };
  const [, from, to] = range?.match(/^bytes=(\d+)-(\d*)$/) ?? [];
  if (from === undefined) return { status: 200, headers, body: data };
  const end = Math.min(to ? Number(to) : data.length - 1, data.length - 1);
  return { status: 206, headers: { ...headers, 'content-range': `bytes ${from}-${end}/${data.length}` },
    body: data.subarray(Number(from), end + 1) };
}

export function respond(url, range) {
  const { hostname, pathname, searchParams } = new URL(url);
  const page = hostname === 'm.youtube.com' ? mobileBody(searchParams.has('bare')) : desktopBody;
  // The extension plays the second track in a hidden embedded player of the same video
  // or, when the user chose one, of another video.
  const id = pathname === '/watch' ? searchParams.get('v') : pathname.match(/^\/embed\/([\w-]{11})$/)?.[1];
  if (id === VIDEO_ID || id === OTHER_ID) return { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp }, body: html(page, id) };
  if (pathname === '/videoplayback') return { status: 403, headers: { 'content-type': 'text/plain' }, body: '' };
  if (pathname === '/media.wav') return media(shortWav ??= wav(), range);
  if (pathname === '/media-long.wav') return media(longWav ??= wav(40), range);
  if (pathname === '/api/timedtext') {
    if (stubOptions.requirePot && !searchParams.get('pot')) return { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: '' };
    const uk = searchParams.get('lang') === 'uk' || searchParams.get('tlang') === 'uk';
    const events = [0, 1, 2].map(i => ({ tStartMs: i * 5000, dDurationMs: 5000,
      segs: [{ utf8: uk ? ['Доброго ранку.', 'Як справи?', 'Усе добре.'][i] : ['Good morning.', 'How are you?', 'All is well.'][i] }] }));
    return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ events }) };
  }
  // Search (the panel's search for the second video): one result, the other video.
  if (pathname === '/youtubei/v1/search') return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    contents: { twoColumnSearchResultsRenderer: { primaryContents: { sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: [
      { videoRenderer: { videoId: OTHER_ID, title: { runs: [{ text: 'Other stub video' }] }, ownerText: { runs: [{ text: 'Stub channel' }] },
        lengthText: { simpleText: '0:40' }, thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/' + OTHER_ID + '/default.jpg' }] } } }
    ] } }] } } } } }) };
  // YouTube's own logging and ad endpoints, which ad blockers filter; the extension probes them.
  if (pathname === '/generate_204' || /^\/(youtubei\/v1\/log_event|pagead\/|api\/stats\/)/.test(pathname)) {
    return { status: 204, headers: {}, body: '' };
  }
  return { status: 404, headers: { 'content-type': 'text/plain' }, body: 'not found' };
}

// Makes the panel's closed shadow root reachable and replaces the folder picker with
// the page's private file system, so saving can be checked without a dialog.
export const testHooks = `
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) { return attach.call(this, {...init, mode: 'open'}); };
  window.__folderPicks = 0;
  window.showDirectoryPicker = async () => { window.__folderPicks++; return navigator.storage.getDirectory(); };
`;
