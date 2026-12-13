import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from '../helpers/load.mjs';

const { parseVideoLink } = load(['shared/video-link.js']).bilingualVideoLink;
const parse = text => plain(parseVideoLink(text));

test('YouTube links of every shape give the video ID', () => {
  for (const link of [
    'https://www.youtube.com/watch?v=zyxwvutsrqp',
    'https://m.youtube.com/watch?v=zyxwvutsrqp&list=PL1&index=2',
    'https://music.youtube.com/watch?v=zyxwvutsrqp',
    'youtube.com/watch?feature=share&v=zyxwvutsrqp',
    'https://youtu.be/zyxwvutsrqp',
    'https://www.youtube.com/shorts/zyxwvutsrqp',
    'https://www.youtube.com/live/zyxwvutsrqp?si=abc',
    'https://www.youtube.com/embed/zyxwvutsrqp',
    'https://www.youtube-nocookie.com/embed/zyxwvutsrqp',
    '  zyxwvutsrqp  '
  ]) assert.deepEqual(parse(link), { id: 'zyxwvutsrqp', start: 0 }, link);
});

test('a time code becomes the start offset in seconds', () => {
  assert.equal(parse('https://youtu.be/zyxwvutsrqp?t=90').start, 90);
  assert.equal(parse('https://www.youtube.com/watch?v=zyxwvutsrqp&t=1m30s').start, 90);
  assert.equal(parse('https://www.youtube.com/watch?v=zyxwvutsrqp&t=1h2m3s').start, 3723);
  assert.equal(parse('https://www.youtube.com/watch?v=zyxwvutsrqp&start=12').start, 12);
  assert.equal(parse('https://www.youtube.com/watch?v=zyxwvutsrqp#t=45s').start, 45);
  assert.equal(parse('https://www.youtube.com/watch?v=zyxwvutsrqp&t=junk').start, 0);
});

test('anything that is not a YouTube video is refused', () => {
  for (const text of ['', 'hello', 'https://example.com/watch?v=zyxwvutsrqp', 'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/@channel', 'https://www.youtube.com/playlist?list=PL1', 'javascript:alert(1)', 'zyxwvutsrq!'])
    assert.equal(parseVideoLink(text), null, text);
});
