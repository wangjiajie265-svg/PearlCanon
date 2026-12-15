"use strict";
const glass = ["#ffb589", "#ffdf88", "#87f1d4", "#88ceff", "#cfbaff"];
const laneX = (j) => 157 + j * 130;
const floorY = 389;
const rowY = (j, n) => 95 + ((floorY - 95) * j) / (n + 1);
function ocean() {
  let key = 965;
  const rand = () => (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rays = Array.from({ length: 26 }, (_, j) => {
    const x = rand() * 970 - 50;
    return `<path d="M${x} -10h${3 + rand() * 95}l${-160 + rand() * 180} 445h-140Z" fill="url(#lightRay)" opacity="${0.04 + 0.17 * rand()}"/>`;
  }).join("");
  const dust = Array.from({ length: 265 }, (_, j) => {
    const x = rand() * 834,
      y = rand() * 490;
    return `<circle class="${j % 17 === 0 ? "spark" : ""}" cx="${x}" cy="${y}" r="${rand() ** 4 * 2 + 0.38}" fill="${j % 6 ? "#95ece9" : "#ffe6ad"}" opacity="${0.12 + rand() * 0.56}"/>`;
  }).join("");
  function frond(x, y, scale, angle, color) {
    let s = `<g transform="translate(${x},${y}) rotate(${angle}) scale(${scale})" fill="${color}"><path d="M0 0Q-20 -94 17 -162C-11 -63 7 -53 6 0"/>`;
    for (let k = 0; k < 10; k++) {
      const flip = k % 2 ? 1 : -1;
      s += `<path transform="translate(${k * k * 0.17 - 5},${-11 - k * 14}) scale(${flip * (0.9 - k * 0.035)},${0.8 - k * 0.043})" d="M0 0Q4 -32 49 -52Q36 -10 0 0Z"/>`;
    }
    return s + "</g>";
  }
  function fan(x, y, scale, color) {
    let result = "";
    function twig(x, y, l, dir, i) {
      const a = x + l * Math.sin(dir),
        b = y - l * Math.cos(dir);
      result += `<path d="M${x} ${y} Q${a - 3} ${(y + b) / 2} ${a} ${b}" stroke-width="${2 + i}"/>`;
      if (i) {
        twig(a, b, l * 0.79, dir + rand() * 0.6 + 0.12, i - 1);
        twig(a, b, l * 0.86, dir - rand() * 0.65 - 0.15, i - 1);
      }
    }
    twig(0, 0, 36, 0, 5);
    return `<g transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${color}" stroke-linecap="round">${result}</g>`;
  }
  function jelly(x, y, k, rot) {
    let silk = "";
    for (let j = 0; j < 9; j++) {
      const a = j * 8 - 32;
      silk += `<path d="M${a} 0q${j % 2 ? -23 : 23} 21 0 45t${-6 + rand() * 12} ${20 + rand() * 62}" stroke="#85dded" stroke-width="${j % 3 ? 0.9 : 2.4}" fill="none" opacity="${rand() * 0.6 + 0.3}"/>`;
    }
    return `<g transform="translate(${x} ${y}) scale(${k}) rotate(${rot})"><g class="jelly">
   <circle cy="-10" r="92" fill="url(#aura)" opacity=".55"/>${silk}
   <path d="M-42 0C-43 -53 40 -57 42 0Q38 9 27 2Q18 10 10 1Q0 12 -9 1Q-19 9 -27 1Q-37 9 -42 0Z" fill="url(#jellyglass)" stroke="#a2fbff" stroke-width="1.5"/>
   <path d="M-28 1Q-22 -41 3 -37Q24 -35 28 1M-11 3Q-8 -36 2 -38Q12 -23 10 2" stroke="#eafaff" fill="none" opacity=".42"/><ellipse cx="-18" cy="-25" rx="9" ry="3" transform="rotate(-34 -18 -25)" fill="#d7fffe" opacity=".65"/></g></g>`;
  }
  let fish = "";
  for (let i = 0; i < 16; i++) {
    const a = rand() * 75 + 10,
      b = 230 + rand() * 94;
    fish += `<path transform="translate(${i % 2 ? a : 834 - a} ${b}) scale(${(i % 2 ? 1 : -1) * (0.36 + rand() * 0.62)})" d="M0 0Q14 -13 31 0Q15 11 0 0L-12 6L-11 -6Z" fill="#58bec2" opacity=".28"/>`;
  }
  let reeds = "";
  for (let j = 0; j < 18; j++) {
    reeds += frond(
      j % 2 ? rand() * 94 : 834 - rand() * 94,
      520,
      0.46 + rand() * 0.95,
      rand() * 56 - 28,
      ["#0c3948", "#0d4551", "#19596a"][j % 3],
    );
  }
  return `<defs>
 <linearGradient id="deep" x2="0" y2="1"><stop stop-color="#247593"/><stop offset=".34" stop-color="#0c4560"/><stop offset=".8" stop-color="#09283d"/><stop offset="1" stop-color="#071b31"/></linearGradient>
 <linearGradient id="lightRay" x2="0" y2="1"><stop stop-color="#b7fff4"/><stop offset="1" stop-color="#b7fff4" stop-opacity="0"/></linearGradient>
 <radialGradient id="aura"><stop stop-color="#51ede8" stop-opacity=".6"/><stop offset="1" stop-color="#38e3fc" stop-opacity="0"/></radialGradient>
 <linearGradient id="jellyglass" x2=".2" y2="1"><stop stop-color="#9af6ff"/><stop offset="1" stop-color="#60c7db" stop-opacity=".33"/></linearGradient>
 <radialGradient id="pearl" cx=".32" cy=".24" r=".85"><stop stop-color="#fff"/><stop offset=".32" stop-color="#fff6db"/><stop offset=".68" stop-color="#f2ba89"/><stop offset="1" stop-color="#a56853"/></radialGradient>
 ${glass.map((c, j) => `<linearGradient id="gem${j}"><stop stop-color="${c}" stop-opacity=".7"/><stop offset=".33" stop-color="${c}" stop-opacity=".23"/><stop offset=".78" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity=".76"/></linearGradient>`).join("")}
 <linearGradient id="bronze" x2="0" y2="1"><stop stop-color="#ffe8a8"/><stop offset=".5" stop-color="#dfa653"/><stop offset="1" stop-color="#986031"/></linearGradient>
 </defs>
 <rect width="834" height="506" fill="url(#deep)"/>
 ${rays}${dust}${jelly(60, 118, 0.74, 22)}${jelly(785, 186, 0.72, -18)}${jelly(746, 95, 0.44, 20)}${fish}
 <path d="M0 352Q94 348 131 460L245 496H554Q742 463 834 321V506H0" fill="#103347"/>
 ${reeds}${fan(66, 490, 0.66, "#ce776b")}${fan(793, 486, 0.92, "#b85e70")}
 ${frond(16, 514, 0.73, 21, "#092438")}${frond(802, 529, 0.9, -17, "#071e34")}
 <path d="M0 435Q74 442 119 485Q342 511 530 490Q775 498 834 440V506H0" fill="#061a2e"/>
 <path d="M100 19H734" stroke="#d4b883" opacity=".66"/>
 ${[98, 735].map((x) => `<path d="M${x} 11l7 8 -7 8 -7 -8Z" fill="#ead49a"/>`).join("")}`;
}
function chime(j) {
  const x = laneX(j),
    color = glass[j];
  return `<g transform="translate(${x} ${floorY})">
 <g id="bell${j}" class="bell"><circle class="ring" cy="29" r="80" fill="url(#aura)"/>
 <path d="M-5 0Q-7 -13 0 -14Q7 -13 5 0" fill="none" stroke="#edd497" stroke-width="3"/>
 <path d="M-36 48C-17 29 -32 0 0 0C32 0 17 29 36 48Q0 59 -36 48Z" fill="url(#gem${j})" stroke="${color}" stroke-width="2.5"/>
 <ellipse cy="48" rx="35" ry="7" fill="#132e3e" stroke="${color}" stroke-width="2.1"/>
 <circle cy="52" r="6" fill="url(#pearl)"/>
 <path d="M-20 35Q-15 27 -15 15Q-14 8 -8 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".68"/>
 <path d="M0 16L4 24L0 32L-4 24Z" fill="${color}"/>
 <path d="M-14 4H14" stroke="url(#bronze)" stroke-width="5" stroke-linecap="round"/>
 </g><text y="86" fill="${color}" font-size="18" font-weight="600">${Pearl.notes[j]}</text></g>`;
}
