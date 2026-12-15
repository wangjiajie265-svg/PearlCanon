"use strict";
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const phases = ["浅湾初响", "双潮回声", "寂静交汇"];
const storeKey = "pearl-canon-1";
let stage = 0,
  best = {},
  slots,
  board,
  past,
  suggestion,
  audio,
  playback;
try {
  const record = JSON.parse(localStorage.getItem(storeKey) || "{}");
  if (Number.isInteger(record.stage) && scores[record.stage]) stage = record.stage;
  for (let i = 0; i < scores.length; i++)
    if (Number.isSafeInteger(record.best?.[i]) && record.best[i] > 0) best[i] = record.best[i];
} catch {}
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify({ stage, best }));
  } catch {
    $("storage").textContent = "进度仅在本页暂存";
  }
}
function bridge(d, row, slot) {
  const [a, b] = Pearl.port(d, slot),
    on = slots[row] === slot;
  const label = `第 ${row + 1} 排，${Pearl.notes[a]} 到 ${Pearl.notes[b]}，延迟 ${Math.abs(d)} 拍`;
  const hilite = suggestion?.row === row && suggestion.slot === slot;
  const y = rowY(row + 1, slots.length),
    x = laneX(slot) + 65;
  const arrows = Math.abs(d) === 1 ? "M-6 -7L4 0L-6 7" : "M-12 -7L-2 0L-12 7 M1 -7L11 0L1 7";
  const metal = on
    ? `<rect x="-65" y="-12" width="130" height="24" rx="12" fill="#ffce7c" stroke="#ffe5ae" stroke-width="2"/><path d="M-49 -7H49" stroke="#fff8ce" stroke-width="3" opacity=".75"/>`
    : `<path d="M-54 0H-19M19 0H54" class="dash" stroke="#9cd8d7" stroke-width="2" stroke-dasharray="5 5"/>`;
  return `<g role="button" aria-pressed="${on}" aria-label="${label}" tabindex="0" class="bridge ${on ? "on" : ""} ${hilite ? "hinted" : ""}" data-row="${row}" data-slot="${slot}" transform="translate(${x} ${y})">
 <rect class="hot" x="-64" y="-20" width="128" height="40" rx="14" fill="transparent"/>
 ${metal}<path d="${arrows}" transform="scale(${Math.sign(d)} 1)" stroke="${on ? "#5c3e22" : "#c3f4ed"}" fill="none" stroke-width="${on ? 4 : 2.7}" stroke-linecap="round" stroke-linejoin="round"/>
 ${on ? [-65, 65].map((k) => `<circle cx="${k}" r="11" fill="url(#bronze)" stroke="#ffebb0" stroke-width="2"/><circle cx="${k}" r="5" fill="#204d57"/>`).join("") : ""}</g>`;
}
function instrument() {
  const n = slots.length;
  const strings = glass
    .map((c, j) => {
      const beads = Array.from(
        { length: 4 },
        (_, b) =>
          `<circle cy="${85 - 17 * b}" r="${(board.seed[j] >> b) & 1 ? 7.8 : 2.7}" fill="${(board.seed[j] >> b) & 1 ? "url(#pearl)" : c}"/>`,
      ).join("");
      const joints = board.rows
        .map(
          (_, i) => `<circle cy="${rowY(i + 1, n)}" r="7" stroke-width="2" fill="#164256" stroke="${c}"/>`,
        )
        .join("");
      return `<g transform="translate(${laneX(j)})"><path d="M0 22V388" stroke="${c}" stroke-width="1.7" opacity=".75"/><path d="M-9 19H9" stroke="url(#bronze)" stroke-width="7" stroke-linecap="round"/>${beads}${joints}</g>${chime(j)}`;
    })
    .join("");
  $("instrument").innerHTML =
    strings + board.rows.map((d, row) => [0, 1, 2, 3].map((k) => bridge(d, row, k)).join("")).join("");
  $("compact").innerHTML =
    n < 4
      ? ""
      : `<details><summary>精确移桥</summary>${board.rows
          .map(
            (d, i) =>
              `<div><small>${pad(i + 1)}</small>${[0, 1, 2, 3]
                .map((k) => {
                  const [a, b] = Pearl.port(d, k);
                  return `<button data-row="${i}" data-slot="${k}" aria-pressed="${slots[i] === k}">${Pearl.notes[a]}${Math.abs(d) === 1 ? "→" : "⇉"}${Pearl.notes[b]}</button>`;
                })
                .join("")}</div>`,
          )
          .join("")}</details>`;
}
function grid(result) {
  let s = "<i></i>",
    desc = [];
  for (let j = 0; j < 12; j++) s += `<i data-col="${j}">${j + 1}</i>`;
  for (let i = 0; i < 5; i++) {
    s += `<strong style="color:${glass[i]}">${Pearl.notes[i]}</strong>`;
    for (let j = 0; j < 12; j++) {
      const flag = 1 << j,
        hit = result[i] & flag,
        need = board.target[i] & flag;
      const kind = hit ? (need ? "match" : "extra") : need ? "miss" : "";
      const msg = `${Pearl.notes[i]} 第 ${j + 1} 拍${hit ? (need ? "吻合" : "多出") : need ? "缺少" : "休止"}`;
      if (kind) desc.push(msg);
      s += `<i data-col="${j}" title="${msg}"><b class="${kind}" style="--note:${glass[i]}"></b></i>`;
    }
  }
  $("grid").innerHTML = s;
  $("grid").setAttribute("aria-label", desc.join("，"));
}
function redraw() {
  stop();
  const { result, layers } = Pearl.run(board, slots);
  const off = Pearl.mismatch(result, board.target);
  if (!off) {
    best[stage] = Math.min(best[stage] || Infinity, past.length);
    save();
  }
  const expanded = $("compact").querySelector("details")?.open;
  instrument();
  if (expanded && $("compact").firstChild) $("compact").firstChild.open = true;
  grid(result);
  const clashes = layers.reduce((n, l) => n + Pearl.count(l.cancel), 0);
  $("moves").textContent = `${past.length} 步${best[stage] ? " · 最佳 " + best[stage] : ""}`;
  $("progress").textContent = `通关 ${Object.keys(best).length} / 18`;
  $("delta").textContent = off ? `还差 ${off} 个音` : "全部吻合";
  $("undo").disabled = $("reset").disabled = !past.length;
  $("hint").hidden = !off;
  $("next").hidden = !!off;
  $("next").textContent = stage === 17 ? "返回选关" : "下一关　→";
  $("state").textContent = off ? "调音手记" : "合奏成功";
  $("lesson").textContent = !off
    ? `《${board.title}》已完成。播放听听完整旋律，也可以把它保存为 WAV。`
    : stage === 0
      ? "金色音桥会复制经过的珍珠。把桥移到有珠子的弦旁，让 E 钟也响起来。"
      : stage < 6
        ? "原珠继续下落，副本沿箭头走，晚一拍到达邻弦。把空圈补齐，消去多余的音。"
        : stage < 12
          ? "双箭头的副本会晚两拍。下方的桥还会继续复制上方送来的珍珠。"
          : "两颗珍珠在同一桥口同时到达，都会消失。试着用这条规则去掉多余的音。";
  $("mini").innerHTML =
    `<span>→　晚 1 拍</span>${stage >= 6 ? "<span>⇉　晚 2 拍</span>" : ""}<span>◎　相消 ${clashes} 次</span>`;
  $("tip").textContent = suggestion
    ? `从上数第 ${suggestion.row + 1} 排，点亮框中的箭头。最快还需 ${suggestion.distance} 步。`
    : !off
      ? "所有音符已对齐，试着播放你的合奏。"
      : stage === 0
        ? "点虚线移动金色音桥，再按「播放落珠」。"
        : "每排只有一座桥。点同排的虚线就能移动它。";
}
function choose(i) {
  stage = i;
  board = scores[i];
  slots = board.start.slice();
  past = [];
  suggestion = null;
  $("chapter").textContent = `CH. ${pad(1 + Math.floor(i / 6))}　${phases[Math.floor(i / 6)]}`;
  $("title").textContent = `${pad(i + 1)}　${board.title}`;
  save();
  redraw();
}
function move(e) {
  const btn = e.target.closest("[data-row]");
  if (!btn) return;
  const row = Number(btn.dataset.row),
    slot = Number(btn.dataset.slot);
  if (slots[row] === slot) return;
  past.push(slots.slice());
  slots[row] = slot;
  suggestion = null;
  redraw();
  if (e.type === "keydown")
    $("instrument").querySelector(`[data-row="${row}"][data-slot="${slot}"]`).focus();
}
$("compact").onclick = $("instrument").onclick = move;
$("instrument").onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    move(e);
  }
};
$("undo").onclick = () => {
  if (past.length) {
    slots = past.pop();
    suggestion = null;
    redraw();
  }
};
$("reset").onclick = () => choose(stage);
$("next").onclick = () => {
  if (stage < 17) choose(stage + 1);
  else picker();
};
$("hint").onclick = () => {
  suggestion = Pearl.hint(board, slots);
  redraw();
};

function stop() {
  if (!playback) return;
  if (playback.source) playback.source.stop();
  cancelAnimationFrame(playback.frame);
  playback = null;
  $("drops").innerHTML = "";
  $("grid")
    .querySelectorAll(".lit")
    .forEach((el) => el.classList.remove("lit"));
  for (let j = 0; j < 5; j++) {
    $("bell" + j).removeAttribute("transform");
    $("bell" + j).querySelector(".ring").style.opacity = 0;
  }
  $("play").textContent = "▶　播放落珠";
  $("hear").textContent = "♫　聆听目标";
}
async function play(target) {
  const same = playback?.target === target;
  stop();
  if (same) return;
  const state = (playback = { target });
  $(target ? "hear" : "play").textContent = "■　停止播放";
  const bpm = Number($("tempo").value),
    sec = 60 / bpm;
  const { segments, clashes, result } = Pearl.paths(board, slots);
  const score = target ? board.target : result;
  const events = Pearl.scoreEvents(score);
  const pcm = Chimes.render(score, bpm);
  let clock;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    if (playback !== state) return;
    const buf = audio.createBuffer(1, pcm.length, Chimes.sr);
    buf.copyToChannel(pcm, 0);
    const src = (state.source = audio.createBufferSource());
    src.buffer = buf;
    src.connect(audio.destination);
    const origin = audio.currentTime + 0.055;
    src.start(origin + (target ? 0 : sec));
    clock = () => audio.currentTime - origin;
  } catch {
    if (playback !== state) return;
    $("tip").textContent = "声音不可用，正在显示节拍。仍可导出 WAV。";
    const origin = performance.now();
    clock = () => (performance.now() - origin) / 1000;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cols = Array.from({ length: 12 }, (_, j) => $("grid").querySelectorAll(`[data-col="${j}"]`));
  let prev = -1;
  function tick() {
    if (playback !== state) return;
    const t = clock() / sec + (target ? 1 : 0),
      beat = t - 1;
    if (beat * sec >= pcm.length / Chimes.sr) {
      stop();
      return;
    }
    const b = Math.floor(beat);
    if (b !== prev) {
      cols[prev]?.forEach((el) => el.classList.remove("lit"));
      cols[b]?.forEach((el) => el.classList.add("lit"));
      prev = b;
    }
    let s = "";
    const n = slots.length;
    if (!target && !reduced) {
      for (const p of segments) {
        const u = (t - p.time) / p.duration;
        if (u < 0 || u >= 1) continue;
        const dx = laneX(p.to) - laneX(p.lane);
        const x = laneX(p.lane) + u * dx,
          y = rowY(p.row + (p.isCopy ? 0 : u), n);
        s += `<g transform="translate(${x} ${y})"><circle r="31" fill="url(#aura)"/><circle r="9.8" fill="url(#pearl)" stroke="#fff"/></g>`;
      }
      for (const p of clashes) {
        const u = ((t - p.time) * sec) / 0.46;
        if (u < 0 || u >= 1) continue;
        s += `<circle cx="${laneX(p.lane)}" cy="${rowY(p.row, n)}" r="${14 + u * 29}" stroke="#ff9c92" stroke-width="4" fill="none" opacity="${1 - u}"/>`;
      }
    }
    $("drops").innerHTML = s;
    for (let j = 0; j < 5; j++) {
      let angle = 0,
        flash = 0;
      for (const hit of events) {
        const age = (beat - hit.beat) * sec;
        if (hit.lane !== j || age < 0) continue;
        angle += 22 * Math.exp(-age * 5) * Math.sin(age * 18);
        flash = Math.max(flash, Math.exp(-age * 4));
      }
      const el = $("bell" + j);
      if (!reduced) el.setAttribute("transform", `rotate(${angle})`);
      el.querySelector(".ring").style.opacity = flash;
    }
    state.frame = requestAnimationFrame(tick);
  }
  tick();
}
$("tempo").onchange = stop;
$("play").onclick = () => play(false);
$("hear").onclick = () => play(true);
$("save").onclick = () => {
  const bytes = Chimes.wav(Pearl.run(board, slots).result, Number($("tempo").value));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
  a.download = `PearlCanon-${pad(stage + 1)}.wav`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
};
function modal(title, html) {
  stop();
  $("dialogtitle").textContent = title;
  $("body").innerHTML = html;
  $("dialog").showModal();
}
function picker() {
  modal(
    "选择关卡",
    phases
      .map(
        (title, i) =>
          `<h3>${pad(i + 1)}　${title}</h3><div class="list">${scores
            .slice(6 * i, 6 * i + 6)
            .map(({ title }, k) => {
              const j = i * 6 + k;
              return `<button data-level="${j}" aria-pressed="${j === stage}"><small>${pad(j + 1)} ${best[j] ? "✓ " + best[j] + " 步" : ""}</small>${title}</button>`;
            })
            .join("")}</div>`,
      )
      .join(""),
  );
}
$("body").onclick = (e) => {
  const el = e.target.closest("[data-level]");
  if (el) {
    $("dialog").close();
    choose(Number(el.dataset.level));
  }
};
$("picker").onclick = picker;
$("help").onclick = () =>
  modal(
    "让钟琴奏出同一段旋律",
    `<h3>01　看谱</h3><p>五行对应从左到右的五口钟，列数是节拍。实心表示吻合，空圈还缺一声，叉号表示当前多敲了一声。让空圈和叉号都消失即可过关，不开声音也能玩。</p>
<h3>02　移动音桥</h3><p>顶端的珍珠从下往上依次出发，每格一拍。点击虚线就能把这一排的金桥移过去。经过箭尾的珠子继续直落，另一个副本走到箭头那根弦上。单箭头晚一拍，双箭头晚两拍。</p>
<h3>03　听回声</h3><p>副本可以进入下一排继续分流。两颗珠子同时到达同一座桥的出口，会一起消失。试试调慢速度，观察粉色波纹。WAV 按当前摆法和速度保存。</p>`,
  );
$("close").onclick = () => $("dialog").close();
window.addEventListener("pagehide", stop);
$("art").innerHTML = ocean();
choose(stage);
