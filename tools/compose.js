"use strict";
const P = require("../web/core");
const fs = require("node:fs");
let state = 260515;
function rnd(n) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return (state >>> 9) % n;
}
const titles = [
  "第一颗星",
  "向左的水流",
  "回音廊",
  "空贝壳",
  "分水岭",
  "夜航灯",
  "珊瑚小径",
  "双潮之间",
  "缓落",
  "流沙上行",
  "浮游剧场",
  "水母灯会",
  "相逢无声",
  "退潮线",
  "水下星图",
  "长夜快板",
  "五色海",
  "天亮之前",
];
function make(level) {
  const n = [1, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 4, 5, 5, 6, 6, 6][level];
  const moves = [1, 1, 2, 2, 2, 3, 2, 2, 3, 3, 3, 4, 3, 4, 4, 4, 5, 6][level];
  const echo = level >= 6,
    cross = level >= 12;
  for (let trial = 0; trial < 50000; trial++) {
    const seed = [0, 0, 0, 0, 0];
    for (let i = 0; i < (level < 4 ? 3 : level < 10 ? 4 : 6); i++)
      seed[rnd(5)] |= 1 << rnd(level < 4 ? 3 : 4);
    if (level === 0) seed.splice(0, 5, 0, 5, 0, 1, 0);
    if (cross) seed[rnd(5)] |= 1 << rnd(4);
    if (seed.filter(Boolean).length < 2 || !seed.some((v) => v & 1)) continue;
    const rows = Array.from(
      { length: n },
      (_, i) => (level === 0 ? 1 : level === 1 ? -1 : rnd(2) ? 1 : -1) * (echo && i === 0 ? 2 : 1),
    );
    if (echo && level > 7) rows[1] *= 2;
    const slots = rows.map(() => (level === 0 ? 1 : rnd(4)));
    const board = { title: titles[level], seed, rows };
    const { layers, result: target } = P.run(board, slots);
    const cancels = layers.reduce((s, r) => s + P.count(r.cancel), 0);
    if (!layers.every((x) => x.copy) || (cross && !cancels) || (!cross && cancels)) continue;
    if (target.filter(Boolean).length < Math.min(n + 1, 4) || target.some((v) => v >= 4096)) continue;
    if (P.scoreEvents(target).length < Math.min(level + 3, 11)) continue;
    if (level > 5 && Math.max(...target) < 32) continue;
    board.target = target;
    if (P.solutions(board).length !== 1) continue;
    for (let retry = 0; retry < 100; retry++) {
      const start = slots.slice(),
        left = Array.from(slots.keys());
      for (let j = 0; j < moves; j++) {
        const i = left.splice(rnd(left.length), 1)[0];
        start[i] = level === 0 ? 3 : (slots[i] + 1 + rnd(3)) % 4;
      }
      const v = P.run(board, start);
      if (!cross && v.layers.some((e) => e.cancel)) continue;
      if (P.mismatch(v.result, target) < moves) continue;
      return { ...board, start };
    }
  }
  throw Error("No puzzle at " + level);
}
const levels = titles.map((_, i) => make(i));
fs.writeFileSync(
  "web/levels.js",
  "const scores=" +
    JSON.stringify(levels, null, 2) +
    '\nif(typeof module!=="undefined")module.exports=scores\n',
);
console.log(levels.length, "unique puzzles");
