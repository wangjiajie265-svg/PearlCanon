"use strict";
const Pearl = (() => {
  const notes = ["C", "D", "E", "G", "A"],
    freq = [261.625565, 293.664768, 329.627557, 391.995436, 440];
  const beats = 12;
  function port(d, slot) {
    return d > 0 ? [slot, slot + 1] : [slot + 1, slot];
  }
  function run({ seed, rows }, slots) {
    if (
      !Array.isArray(seed) ||
      seed.length !== 5 ||
      !seed.every((v) => Number.isInteger(v) && v >= 0 && v < 16) ||
      rows.length < 1 ||
      rows.length > 6 ||
      rows.length !== slots.length ||
      !rows.every((d) => [-2, -1, 1, 2].includes(d)) ||
      !slots.every((x) => Number.isInteger(x) && x >= 0 && x < 4)
    )
      throw Error("无效琴谱。");
    const current = seed.slice(),
      layers = [];
    for (let i = 0; i < rows.length; i++) {
      const [src, dest] = port(rows[i], slots[i]),
        delay = Math.abs(rows[i]);
      const copy = current[src] << delay;
      layers.push({ src, dest, delay, input: current.slice(), copy, cancel: current[dest] & copy });
      current[dest] ^= copy;
    }
    if (current.some((v) => v >= 1 << beats)) throw Error("节拍超出范围。");
    return { result: current, layers };
  }
  function count(v) {
    let n = 0;
    while (v) {
      n++;
      v &= v - 1;
    }
    return n;
  }
  const mismatch = (a, b) => a.reduce((s, v, i) => s + count(v ^ b[i]), 0);
  const changed = (a, b) => a.reduce((s, v, i) => s + Number(v !== b[i]), 0);
  function solutions({ seed, rows, target }) {
    const answers = [],
      slots = [],
      line = seed.slice();
    function next(i) {
      if (i === rows.length) {
        if (line.every((x, j) => target[j] === x)) answers.push(slots.slice());
        return;
      }
      const d = rows[i];
      for (let p = 0; p < 4; p++) {
        const [a, b] = port(d, p);
        line[b] ^= line[a] << Math.abs(d);
        slots.push(p);
        next(i + 1);
        slots.pop();
        line[b] ^= line[a] << Math.abs(d);
      }
    }
    next(0);
    return answers;
  }
  function hint(board, slots) {
    const set = solutions(board);
    if (!set.length) throw Error("当前谱面无解。");
    const best = set.reduce((a, b) => (changed(slots, a) <= changed(slots, b) ? a : b));
    const row = best.findIndex((v, i) => slots[i] !== v);
    return row < 0 ? null : { row, slot: best[row], distance: changed(best, slots) };
  }
  function scoreEvents(result) {
    return result.flatMap((v, lane) =>
      Array.from({ length: beats }, (_, b) => b)
        .filter((b) => v & (1 << b))
        .map((b) => ({ lane, beat: b })),
    );
  }
  // Travel time through the unbranched instrument is one beat. A bridge holds its copy for extra beats.
  function paths(board, slots) {
    const { result, layers } = run(board, slots);
    const n = layers.length,
      segments = [],
      clashes = [];
    const add = (lane, to, row, time, duration, isCopy) =>
      segments.push({ lane, to, row, time, duration, isCopy });
    for (let i = 0; i < n; i++) {
      const layer = layers[i],
        at = i / (n + 1);
      for (const hit of scoreEvents(layer.input)) {
        add(hit.lane, hit.lane, i, at + hit.beat, 1 / (n + 1), false);
        if (layer.src === hit.lane)
          add(hit.lane, layer.dest, i + 1, (i + 1) / (n + 1) + hit.beat, layer.delay, true);
        if (hit.lane === layer.dest && layer.cancel & (1 << hit.beat))
          clashes.push({ lane: hit.lane, row: i + 1, time: hit.beat + (i + 1) / (n + 1) });
      }
    }
    for (const hit of scoreEvents(result))
      add(hit.lane, hit.lane, n, hit.beat + n / (n + 1), 1 / (n + 1), false);
    return { segments, clashes, result };
  }
  return { notes, freq, beats, port, run, solutions, hint, mismatch, changed, count, scoreEvents, paths };
})();
if (typeof module !== "undefined") module.exports = Pearl;
