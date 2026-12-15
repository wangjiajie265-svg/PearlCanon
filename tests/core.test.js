"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Pearl = require("../web/core");
const scores = require("../web/levels");
const Chimes = require("../web/chimes");

// Independent reference: individual time-stamped arrivals grouped by lane.
function route(board, slots) {
  const lanes = board.seed.map((v) => new Set([0, 1, 2, 3].filter((b) => Math.floor(v / 2 ** b) % 2)));
  let cancelled = 0;
  board.rows.forEach((offset, i) => {
    const gap = slots[i],
      from = gap + Number(offset < 0),
      to = gap + Number(offset > 0);
    for (const beat of lanes[from]) {
      const arrival = beat + Math.abs(offset);
      if (lanes[to].delete(arrival)) cancelled++;
      else lanes[to].add(arrival);
    }
  });
  return { cancelled, notes: lanes.map((times) => Array.from(times).reduce((sum, b) => sum + 2 ** b, 0)) };
}
test("all 17,700 layouts agree with arrival simulation and every level has exactly one answer", () => {
  let total = 0;
  assert.equal(scores.length, 18);
  scores.forEach((board, i) => {
    const win = [];
    for (let mask = 0; mask < 4 ** board.rows.length; mask++) {
      const slots = board.rows.map((_, j) => Math.floor(mask / 4 ** j) % 4);
      const ref = route(board, slots);
      const { result, layers } = Pearl.run(board, slots);
      assert.deepEqual(result, ref.notes);
      assert.equal(
        layers.reduce((s, l) => s + Pearl.count(l.cancel), 0),
        ref.cancelled,
      );
      if (ref.notes.every((n, k) => n === board.target[k])) {
        win.push(slots);
        assert.equal(ref.cancelled > 0, i >= 12);
      }
      total++;
    }
    assert.equal(win.length, 1);
    assert.deepEqual(Pearl.solutions(board), win);
    const slots = board.start.slice();
    let remaining = Pearl.changed(slots, win[0]);
    assert.ok(remaining > 0);
    while (remaining) {
      const hint = Pearl.hint(board, slots);
      assert.equal(hint.distance, remaining--);
      slots[hint.row] = hint.slot;
    }
    assert.deepEqual(slots, win[0]);
    assert.equal(Pearl.hint(board, slots), null);
  });
  assert.equal(total, 17700);
});
test("animated bell arrival times, copies and cancellation points agree with the score", () => {
  for (const b of scores) {
    for (const slots of [b.start, ...Pearl.solutions(b)]) {
      const { result, segments, clashes } = Pearl.paths(b, slots);
      const final = segments.filter((p) => !p.isCopy && p.row === slots.length);
      const events = Pearl.scoreEvents(result);
      assert.equal(final.length, events.length);
      events.forEach(({ lane, beat }, i) => {
        assert.equal(final[i].lane, lane);
        assert.ok(Math.abs(final[i].time + final[i].duration - beat - 1) < 1e-8);
      });
      for (const p of segments.filter((p) => p.isCopy)) {
        assert.equal(p.duration * (p.to - p.lane), b.rows[p.row - 1]);
      }
      for (const c of clashes) {
        const arriving = segments.filter(
          (p) =>
            p.to === c.lane &&
            p.row + Number(!p.isCopy) === c.row &&
            Math.abs(p.time + p.duration - c.time) < 1e-7,
        );
        assert.equal(arriving.length, 2);
        assert.equal(arriving.filter((p) => p.isCopy).length, 1);
      }
    }
  }
});
test("the bridge cannot be placed outside the strings", () => {
  assert.throws(() => Pearl.run(scores[0], [4]));
  assert.throws(() => Pearl.run(scores[0], [-1]));
  assert.throws(() => Pearl.run(scores[0], []));
});
test("WAV header, quantization, amplitude and attack delay", () => {
  const score = [0, 0, 2, 2, 0],
    bpm = 144;
  const wave = Chimes.render(score, bpm);
  const raw = Buffer.from(Chimes.wav(score, bpm));
  assert.equal(raw.toString("ascii", 0, 4), "RIFF");
  assert.equal(raw.readUInt32LE(4), raw.length - 8);
  assert.equal(raw.toString("ascii", 8, 16), "WAVEfmt ");
  assert.equal(raw.readUInt32LE(24), 32000);
  assert.equal(raw.readUInt16LE(34), 16);
  assert.equal(raw.readUInt32LE(40), wave.length * 2);
  let peak = 0;
  for (let i = 0; i < wave.length; i++) {
    peak = Math.max(peak, Math.abs(wave[i]));
    assert.ok(Math.abs(raw.readInt16LE(44 + i * 2) / 32767 - wave[i]) < 0.00002);
    if (i < Math.round((32000 * 60) / bpm)) assert.equal(wave[i], 0);
  }
  assert.ok(peak > 0.25 && peak <= 0.721);
});
