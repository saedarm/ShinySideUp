// Road: the drive between stops. Steer up and down, left brakes, right speeds up. Four hits and the car is done.
'use strict';
const LANES = [415, 540, 665, 790], ROAD = { hits: 4, gap: 680, v: 500 };
const startRoad = name => {
  const L = ROADS[name], r = G.rng(name.charCodeAt(4) * 91 + G.save.flags.runs), o = []; let open = 1;
  for (let i = 0; i < L.rows; i++) { const x = 1300 + i * ROAD.gap; open = clamp(open + (r() * 3 | 0) - 1, 0, 3); const lanes = [0, 1, 2, 3].filter(l => l !== open), n = r() < L.two ? 3 : r() < .6 ? 2 : 1; for (let j = 0; j < n; j++) { const l = lanes.splice(r() * lanes.length | 0, 1)[0], k = ['down', 'dumpster', 'block', 'barrel', 'tank'][r() * 5 | 0]; o.push({ n: k, x: x + jit(60), y: LANES[l] + 20, w: { down: 330, dumpster: 190, block: 175, barrel: 54, tank: 44 }[k] }); } if (i % 5 === 3) o.push({ n: i % 2 ? 'aid' : 'ammo', x: x + 330, y: LANES[open] + 14, w: 40, good: true }); }
  build('lot'); const len = 1300 + L.rows * ROAD.gap + 700; Object.assign(G, { road: { name, len, o, v: 200, hp: ROAD.hits, hurt: 0, next: L.next }, crowd: [], zs: [], items: [], bodies: [], solid: [], fence: [], car: { x: 200, y: 590, up: true, spin: 0 }, p: { ...G.p, x: 200, y: 590, safe: 0 }, done: { wheel: 1 } });
  for (let i = 0; i < L.walkers; i++) G.zs.push({ x: 1000 + r() * (len - 1500), y: 350 + r() * 520, look: r() * 8 | 0, kind: r() < .1 ? 'big' : '', hp: 1, v: 20 + r() * 40, t: r() * 4, face: r() < .5 ? 1 : -1, stun: 0, wind: 0 });
  camX = 500; camY = 560; UI.info(''); UI.goal('Drive. Up and down to steer, left to brake'); UI.say(L.talk);
};
for (const n of Object.keys(ROADS)) G.rooms[n] = () => startRoad(n);
const roadTick = dt => {
  const R = G.road, c = G.car, p = G.p, a = I.axes(); shake *= Math.exp(-dt * 9); R.hurt -= dt; R.v = lerp(R.v, ROAD.v + (a.x > 0 ? 190 : 260) * a.x, 1 - Math.exp(-dt * 1.6)); c.x += R.v * dt; c.y = clamp(c.y + a.y * 400 * dt, 385, 815); p.x = c.x; p.y = c.y;
  for (const o of [...R.o]) if (Math.abs(o.x - c.x) < 165 + o.w / 2 && Math.abs(o.y - 8 - c.y) < 64) {
    R.o.splice(R.o.indexOf(o), 1); if (o.good) { S.good(); if (o.n === 'aid') { R.hp = Math.min(ROAD.hits, R.hp + 1); word(c.x + 80, c.y - 150, 'PATCHED', 40, '#e5b32e'); } else { G.save.ammo += 4; word(c.x + 80, c.y - 150, '+4 rounds', 36, '#e5b32e'); } continue; }
    if (R.hurt > 0) continue; R.hp--; R.hurt = 1.2; R.v *= .35; shake = 20; thud(.5, 1600, 1); clang(); word(o.x, o.y - 100, o.n === 'tank' ? 'BOOM' : pick(['KRUNCH', 'SMASH', 'WHAM']), 76, '#cf3b30'); if (o.n === 'tank') G.booms.push({ x: o.x, y: o.y, t: 0 });
    if (R.hp <= 0) { UI.goal(''); return UI.dead('Wrecked', 'The car took one hit too many. Ease off with left when you can’t see the gap.'); }
  }
  for (const z of G.zs) { z.t += dt * 5; z.x += z.face * z.v * dt; if (Math.abs(z.x - c.x - 20) < 175 && z.y > c.y - 46 && z.y < c.y + 26) { z.hp = 0; G.kills++; R.v *= z.kind === 'big' ? .8 : .95; shake = 6; thud(.14, 700, .7); word(z.x + 60, z.y - 90, pick(['SPLAT', 'SPLORT', 'BONK', 'THWAP']), 42, '#cf3b30'); (R.gore ||= []).push([z.x, z.y]); for (let i = 0; i < 8; i++) G.bits.push({ x: z.x, y: z.y, z: 60, vx: R.v * .8 + jit(200), vy: jit(120), vz: 120 + ar() * 200, t: .6, s: 4 + ar() * 5 }); } }
  G.zs = G.zs.filter(z => z.hp > 0); effects(dt); UI.info(`<div class="hp">${Array.from({ length: ROAD.hits }, (_, i) => `<i class="${i < R.hp ? 'on' : ''}"></i>`).join('')}</div><span>${Math.max(0, Math.ceil((R.len - c.x) / 400))} blocks to go</span>`);
  if (Math.random() < dt * 9 && !G.manual) S.tone(52 + R.v * .05, .16, 'sawtooth', 48, .07);
  if (c.x > R.len) { G.save.kills += G.kills; G.save.time += G.time; G.save.owe = true; G.begin(R.next); }
};
const roadDraw = (vw, vh) => {
  const x0 = camX - vw / 2, x1 = camX + vw / 2; for (let x = Math.floor(x0 / 2000) * 2000; x < x1; x += 2000) X.drawImage(ART.road, x, 0, 2001, 1300); const cw = W + 2 * M; for (let x = Math.floor(x0 * .75 / cw) * cw; x + x0 * .25 < x1; x += cw) X.drawImage(CITY, x + x0 * .25, -400, cw + 1, 620);
  X.fillStyle = INK; X.fillRect(x0, 217, vw, 4); for (const g of G.road.gore || []) { X.fillStyle = '#8e1b18'; X.beginPath(); X.ellipse(g[0] + 40, g[1], 70, 13, 0, 0, TAU); X.ellipse(g[0] - 20, g[1] + 7, 24, 9, 0, 0, TAU); X.fill(); }
};
