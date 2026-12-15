# PearlCanon · 潮汐钟琴

[下载单文件 / Download HTML](https://github.com/wangjiajie265-svg/PearlCanon/releases/download/v0.1.0/PearlCanon.html) · [手机界面](docs/mobile.png) · [最后一关](docs/late.png) · MIT

五口玻璃钟、四拍珍珠、一串等你复原的旋律。点一下虚线，让金色的桥把珍珠送到另一根弦上。18 关，从一次分流到让两颗珍珠同时消失。一个本地 HTML 就能玩，支持键盘、触屏和静音解谜。

![Five suspended glass bells, bridges and the twelve-beat comparison score](docs/preview.png)

## 第一关

- 先点「聆听目标」。空圈是缺的音，叉号是多出的音，实心是吻合的音。
- 点 D 和 E 之间的虚线。D 弦上的珍珠继续往下走，每颗还会分出一颗副本，晚一拍抵达 E。
- 点「播放落珠」看自己的路线。能对上全部音符就可以进入下一关。新手可随时撤销或看提示。

顶端同一根弦的四格从下向上依次发珠。双箭头的副本晚两拍。副本也会被下一排桥复制。两颗同时到达同一座桥出口的珍珠会一起消失，留下粉色波纹。每次移动前都能直接看出当前摆法缺哪些音。

在手机上，四排以上的琴可以展开「精确移桥」。键盘用 Tab 聚焦，空格或 Enter 换桥。若浏览器允许，游戏只在本地记录当前关号和各关的最佳步数。刷新会重置当前摆法。WAV 保存自己当前的摆法，可在未完成时导出。

## How it works

PearlCanon is an original offline music puzzle with a Chinese interface. Open the downloaded file in a recent browser. Pick a dashed slot to move that row's bridge. **播放落珠** plays the board, **聆听目标** plays the goal, **选关** opens all 18 levels. Fill the hollow dots and clear the crosses. The reference playback shows strikes without revealing the solution.

Each string holds a 12-bit score, one bit per beat. A bridge copies every input pulse into the next string after one or two beats, preserving the original. Process rows from top to bottom. For a source `a`, destination `b` and delay `d`, the update is

```js
line[b] ^= line[a] << d
```

XOR models two simultaneous arrivals cancelling at that junction. For the supplied levels the latest possible strike fits within the 12 beats. The puzzle generator uses a fixed seed, rejects idle solution bridges, and enumerates every layout to enforce a single solution. Hints compare the current positions with a solution and identify one differing row. A move can change any one row, so the Hamming distance equals the minimum remaining move count.

The score and pearl paths share an event timeline. Falling through every row takes one beat plus bridge delays. Audio uses locally synthesized partials with separate decay rates, a transient and two quiet echoes. Web Audio and mono PCM16 WAV use the same 32 kHz render. A device may introduce output latency. Reduced motion suppresses drifting jellyfish, moving pearls and bell rotation while retaining the beat cursor. No network requests, samples or external artwork.

## Build and check

```sh
python build.py
node --test tests/core.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Python 3.10+ builds `dist/PearlCanon.html` with the standard library. Tests use Node 22 and the separate Playwright package. To regenerate levels, run `node tools/compose.js` from the repository root. This rewrites `web/levels.js` with equivalent data and plain JSON indentation.

The independent arrival-set test checks all **17,700** layouts across 18 boards, including cancellation counts and solution uniqueness. Other tests cover shortest hints, segment timing and WAV bytes. The offline Chromium test checks five viewport widths, keyboard input, playback switching, downloads, progress recovery and all 18 completions.
