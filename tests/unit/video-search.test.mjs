import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from '../helpers/load.mjs';

const { searchResults, initialDataFromHtml } = load(['shared/video-link.js']).bilingualVideoLink;

// The shapes of YouTube's search answers: www (videoRenderer) and m. (videoWithContextRenderer).
const desktop = { contents: { twoColumnSearchResultsRenderer: { primaryContents: { sectionListRenderer: { contents: [
  { itemSectionRenderer: { contents: [
    { videoRenderer: { videoId: 'zyxwvutsrqp', title: { runs: [{ text: 'Film ' }, { text: '(German)' }] },
      ownerText: { runs: [{ text: 'Channel A' }] }, lengthText: { simpleText: '1:32:05' },
      thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/zyxwvutsrqp/default.jpg' }, { url: 'https://i.ytimg.com/vi/zyxwvutsrqp/hq.jpg' }] } } },
    { channelRenderer: { channelId: 'UC1', title: { simpleText: 'Not a video' } } },
    { videoRenderer: { videoId: 'aaaaaaaaaaa', title: { simpleText: 'Live' }, shortBylineText: { runs: [{ text: 'B' }] },
      thumbnail: { thumbnails: [{ url: '//i.ytimg.com/vi/aaaaaaaaaaa/x.jpg' }] } } },
    { videoRenderer: { videoId: 'zyxwvutsrqp', title: { simpleText: 'Duplicate' } } }
  ] } }
] } } } } };

const mobile = { contents: { sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: [
  { videoWithContextRenderer: { videoId: 'bbbbbbbbbbb', headline: { runs: [{ text: 'Mobile result' }] },
    shortBylineText: { runs: [{ text: 'Channel M' }] }, lengthText: { runs: [{ text: '4:10' }] },
    thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/bbbbbbbbbbb/m.jpg' }] } } }
] } }] } } };

test('search answers give videos with title, channel, length and picture', () => {
  assert.deepEqual(plain(searchResults(desktop)), [
    { id: 'zyxwvutsrqp', title: 'Film (German)', channel: 'Channel A', length: '1:32:05', thumbnail: 'https://i.ytimg.com/vi/zyxwvutsrqp/hq.jpg' },
    { id: 'aaaaaaaaaaa', title: 'Live', channel: 'B', length: '', thumbnail: 'https://i.ytimg.com/vi/aaaaaaaaaaa/x.jpg' }
  ]);
  assert.deepEqual(plain(searchResults(mobile)), [
    { id: 'bbbbbbbbbbb', title: 'Mobile result', channel: 'Channel M', length: '4:10', thumbnail: 'https://i.ytimg.com/vi/bbbbbbbbbbb/m.jpg' }
  ]);
  assert.deepEqual(plain(searchResults(null)), []);
});

test('only pictures from YouTube\'s image servers are kept', () => {
  const data = { videoRenderer: { videoId: 'ccccccccccc', title: { simpleText: 'X' },
    thumbnail: { thumbnails: [{ url: 'https://evil.example/x.jpg' }] } } };
  assert.equal(searchResults(data)[0].thumbnail, '');
});

test('the results page embeds its data in either form', () => {
  const json = JSON.stringify(mobile);
  assert.equal(searchResults(initialDataFromHtml(`<script>var ytInitialData = ${json};</script>`))[0].id, 'bbbbbbbbbbb');
  const escaped = json.replace(/[{}"]/g, c => '\\x' + c.charCodeAt(0).toString(16));
  assert.equal(searchResults(initialDataFromHtml(`<script>var ytInitialData = '${escaped}';</script>`))[0].id, 'bbbbbbbbbbb');
  assert.equal(initialDataFromHtml('<html></html>'), null);
});
