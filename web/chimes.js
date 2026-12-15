"use strict";
const Chimes = (() => {
  const P = typeof module !== "undefined" ? require("./core") : Pearl;
  const sr = 32000,
    pi2 = Math.PI * 2;
  const tones = new Map();
  function waveform(lane) {
    if (tones.has(lane)) return tones.get(lane);
    const hz = P.freq[lane];
    const pcm = new Float32Array(Math.floor(sr * 1.9));
    for (let i = 0; i < pcm.length; i++) {
      const t = i / sr,
        x = t * hz * pi2;
      const tap = (1 - Math.exp(-t * 420)) * Math.min(1, (1.9 - t) * 7);
      pcm[i] =
        tap *
        (0.69 * Math.sin(x) * Math.exp(-t * 2.9) +
          0.24 * Math.sin(x * 2.003) * Math.exp(-t * 3.6) +
          0.15 * Math.sin(x * 3.014) * Math.exp(-t * 5.2) +
          0.075 * Math.sin(x * 5.12) * Math.exp(-t * 10.8) +
          0.07 * Math.sin(x * 8.215) * Math.exp(-t * 65));
    }
    tones.set(lane, pcm);
    return pcm;
  }
  const interval = (bpm) => 60 / bpm;
  function render(score, bpm) {
    const beat = interval(bpm),
      events = P.scoreEvents(score);
    const last = Math.max(0, ...events.map((e) => e.beat));
    const pcm = new Float32Array(Math.ceil((last * beat + 2.3) * sr));
    for (const { lane, beat: b } of events) {
      const start = Math.round(beat * b * sr),
        wave = waveform(lane);
      for (const [delay, gain] of [
        [0, 1],
        [0.159, 0.12],
        [0.297, 0.065],
      ]) {
        const index = start + Math.round(delay * sr);
        for (let j = 0; j < wave.length; j++) pcm[j + index] += wave[j] * gain;
      }
    }
    let peak = 0;
    for (const v of pcm) peak = Math.max(peak, Math.abs(v));
    const k = 0.72 / Math.max(1.9, peak);
    for (let j = 0; j < pcm.length; j++) pcm[j] *= k;
    return pcm;
  }
  function wav(score, bpm) {
    const pcm = render(score, bpm);
    const raw = new ArrayBuffer(44 + 2 * pcm.length),
      v = new DataView(raw);
    const str = (k, s) => {
      for (let i = 0; i < s.length; i++) v.setUint8(k + i, s.charCodeAt(i));
    };
    const u = (k, n) => v.setUint32(k, n, true),
      h = (k, n) => v.setUint16(k, n, true);
    str(0, "RIFF");
    u(4, raw.byteLength - 8);
    str(8, "WAVEfmt ");
    u(16, 16);
    h(20, 1);
    h(22, 1);
    u(24, sr);
    u(28, 2 * sr);
    h(32, 2);
    h(34, 16);
    str(36, "data");
    u(40, pcm.length * 2);
    for (let i = 0; i < pcm.length; i++) v.setInt16(44 + 2 * i, Math.round(pcm[i] * 32767), true);
    return raw;
  }
  return { sr, render, wav, interval };
})();
if (typeof module !== "undefined") module.exports = Chimes;
