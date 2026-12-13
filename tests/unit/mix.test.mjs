import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from '../helpers/load.mjs';

const mixer = load(['shared/mix.js']).bilingualMix;
const { channelMatrix, panGains, applyPreset, otherTime, loopTarget, formatTime } = mixer;
const near = (actual, expected) => plain(actual).forEach((row, i) => row.forEach((x, j) =>
  assert.ok(Math.abs(x - expected[i][j]) < 1e-9, `${JSON.stringify(plain(actual))} ≠ ${JSON.stringify(expected)}`)));
const mix = (changes = {}) => ({ ...mixer.defaults(), ...changes });

test('by default the left list plays in the left ear and the right list in the right ear', () => {
  near(channelMatrix(mix(), 0, 0), [[1, 0], [0, 0]]);
  near(channelMatrix(mix(), 1, 0), [[0, 0], [1, 0]]);
  near(channelMatrix(mix(), 1, 1), [[0, 0], [0, 1]], 'the right channel of the track');
});

test('position, swap, mono and balance', () => {
  const half = Math.SQRT1_2;
  near(channelMatrix(mix({ pans: [0, 1] }), 0, 0), [[half, 0], [half, 0]]);
  near(channelMatrix(mix(), 0, 0, true), [[0, 0], [1, 0]], 'swapped');
  near(channelMatrix(mix({ mono: true }), 0, 0), [[0.5, 0], [0.5, 0]]);
  near(channelMatrix(mix({ balance: 0.5 }), 0, 0), [[0.5, 0], [0, 0]]);
  near(channelMatrix(mix({ pans: [-0.5, 1] }), 0, 'stereo'), [[1, 0], [0, 0.5]], 'stereo track: pan is a balance');
  assert.deepEqual(plain(panGains(1)), [0, 1]);
});

test('mute and solo', () => {
  near(channelMatrix(mix({ muted: [true, false] }), 0, 0), [[0, 0], [0, 0]]);
  near(channelMatrix(mix({ solo: [false, true] }), 0, 0), [[0, 0], [0, 0]]);
  near(channelMatrix(mix({ solo: [false, true] }), 1, 0), [[0, 0], [1, 0]]);
});

test('presets set positions and volumes and clear mute, solo, mono and balance', () => {
  const { mix: result, volumes } = applyPreset(mix({ muted: [true, false], mono: true, balance: 1 }), 'mainRight');
  assert.deepEqual(plain(result.pans), [0, 0]);
  assert.deepEqual(plain(volumes), [30, 100]);
  assert.deepEqual(plain(result.muted), [false, false]);
  assert.equal(result.mono, false);
  assert.equal(result.balance, 0);
  assert.equal(applyPreset(mix(), 'nope').volumes, null);
});

test('the other video follows the main time with its offset and own speed', () => {
  assert.equal(otherTime(10), 10);
  assert.equal(otherTime(10, 5), 15);
  assert.equal(otherTime(10, -2, 1.5), 13);
});

test('A–B repeat', () => {
  assert.equal(loopTarget(4.1, 2, 4), 2, 'past B: back to A');
  assert.equal(loopTarget(3, 2, 4), null);
  assert.equal(loopTarget(0.5, 2, 4), 2, 'before A: to A');
  assert.equal(loopTarget(10, 2, null), null, 'without B nothing happens while playing');
  assert.equal(loopTarget(20, 2, null, true), 2, 'at the end: back to A');
  assert.equal(loopTarget(20, null, null, true), 0, 'whole video');
});

test('times are shown with tenths', () => {
  assert.equal(formatTime(65.25), '1:05.2');
  assert.equal(formatTime(3725), '1:02:05.0');
});
