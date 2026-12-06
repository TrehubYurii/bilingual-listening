// The mixer and timeline logic of the YouTube panel, taken over from the Dual Listening
// two-file player: no DOM and no Web Audio, so that it can be tested on its own.
(() => {
  'use strict';
  const clamp = (value, min, max, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };

  // The panel's mixer settings. Channel 0 is the left list, channel 1 the right one.
  //   pans: -1 (left) .. 1 (right); muted/solo per channel; balance -1..1; mono: both
  //   ears get the whole mix; preservePitch: keep voices natural at other speeds.
  function defaults() {
    return { pans: [-1, 1], muted: [false, false], solo: [false, false], balance: 0, mono: false, preservePitch: true };
  }

  // Equal-power pan: -1 → all left, 0 → both at 0.707, 1 → all right.
  function panGains(pan) {
    const angle = (clamp(pan, -1, 1, 0) + 1) * Math.PI / 4;
    const round = x => Math.abs(x) < 1e-12 ? 0 : x;
    return [round(Math.cos(angle)), round(Math.sin(angle))];
  }

  function audible(mix, index) {
    if (mix.muted[index]) return false;
    return !mix.solo.some(Boolean) || mix.solo[index];
  }

  // The 2×2 matrix [[L←inL, L←inR], [R←inL, R←inR]] that places one channel's track in
  // the output. side: which channel of the track to take: 0 its left, 1 its right,
  // 'stereo' both as they are (the pan then works as a balance).
  function channelMatrix(mix, index, side, swapped = false) {
    const on = audible(mix, index) ? 1 : 0;
    const pan = clamp(mix.pans[index], -1, 1, 0);
    let rows;
    if (side === 'stereo') {
      rows = [[on * (pan > 0 ? 1 - pan : 1), 0], [0, on * (pan < 0 ? 1 + pan : 1)]];
    } else {
      const [left, right] = panGains(pan);
      const input = side === 1 ? [0, 1] : [1, 0];
      rows = [input.map(x => on * left * x), input.map(x => on * right * x)];
    }
    if (swapped) rows = [rows[1], rows[0]];
    if (mix.mono) {
      const both = [(rows[0][0] + rows[1][0]) / 2, (rows[0][1] + rows[1][1]) / 2];
      rows = [both.slice(), both.slice()];
    }
    const balance = clamp(mix.balance, -1, 1, 0);
    const leftBalance = balance > 0 ? 1 - balance : 1;
    const rightBalance = balance < 0 ? 1 + balance : 1;
    return [rows[0].map(x => x * leftBalance), rows[1].map(x => x * rightBalance)];
  }

  // Ready-made arrangements: changes to the mixer and the channel volumes (0..100).
  const PRESETS = {
    split: { pans: [-1, 1], volumes: [100, 100] },     // one track per ear
    soft: { pans: [-0.6, 0.6], volumes: [100, 100] },  // mostly split, a little of each in the other ear
    together: { pans: [0, 0], volumes: [100, 100] },   // both tracks in both ears
    mainLeft: { pans: [0, 0], volumes: [100, 30] },    // the left list in front, the right one quietly behind
    mainRight: { pans: [0, 0], volumes: [30, 100] }
  };

  function applyPreset(mix, name) {
    const preset = PRESETS[name];
    if (!preset) return { mix, volumes: null };
    return { mix: { ...mix, pans: [...preset.pans], muted: [false, false], solo: [false, false], mono: false, balance: 0 },
      volumes: [...preset.volumes] };
  }

  // Where the other video should be when the main one is at t: the other video runs at
  // `speed` times the main speed and is shifted by `offset` seconds.
  function otherTime(t, offset = 0, speed = 1) {
    return t * speed + offset;
  }

  // A–B repeat: the time to jump back to, or null. Without B (or with B before A) the
  // whole video repeats from A (or the start) once it ends.
  function loopTarget(t, a, b, ended = false) {
    const start = Number.isFinite(a) ? a : 0;
    if (Number.isFinite(b) && b > start) return t >= b || t < start - 0.5 ? start : null;
    return ended ? start : null;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '--:--';
    const whole = Math.floor(Math.max(0, seconds) * 10 + 1e-6) / 10;
    const h = Math.floor(whole / 3600);
    const m = Math.floor(whole % 3600 / 60);
    const s = (whole % 60).toFixed(1).padStart(4, '0');
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + s;
  }

  globalThis.bilingualMix = { defaults, panGains, audible, channelMatrix, PRESETS, applyPreset, otherTime, loopTarget, formatTime };
})();
