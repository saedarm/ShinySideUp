// Shiny Side Up: your car is on its roof in a fenced lot, and fixing a car is loud.
// The trick: the crowd goes where the noise is. The fence is your real health bar, so throw hubcaps to move them.
'use strict';
G.blurb = 'You rolled your car into the last fenced lot in the city. The fence holds while it’s quiet. Fixing a car is not quiet.</p><p class="keys">WASD to move, mouse to aim, click to swing. E to use, hold it to work. Q or right click changes what’s in your hand. No mouse: Space hits whatever is closest.';
const W = 1600, H = 1000, M = 300, LOOP = 2 * (W + H);
const RULES = { hp: 5, speed: 235, press: .42, mend: 62, hubs: 3, ammo: 8, calm: 9, maxIn: 14, trickle: 1.7 };
const X = view.getContext('2d'); let k = 1, px = 1, camX = 800, camY = 500, shake = 0; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const size = () => { px = Math.min(devicePixelRatio || 1, 2); view.width = innerWidth * px; view.height = innerHeight * px; k = Math.sqrt(innerWidth * innerHeight / 1120000) * px; }; addEventListener('resize', () => { size(); if (G.mode !== 'play') G.draw(); }); size();
const wins = [], CITY = drawCity(W + 2 * M, wins), GROUND0 = drawGround(W, H, M); let GROUND, dark = 0;
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- the fence: a loop measured clockwise from the top left corner ----------
const at = (s, out = 0) => { s = (s % LOOP + LOOP) % LOOP; if (s < W) return { x: s, y: -out, side: 0 }; s -= W; if (s < H) return { x: W + out, y: s, side: 1 }; s -= H; if (s < W) return { x: W - s, y: H + out, side: 2 }; return { x: -out, y: H - (s - W), side: 3 }; };
const toLoop = p => { const d = [Math.abs(p.y), Math.abs(W - p.x), Math.abs(H - p.y), Math.abs(p.x)], x = clamp(p.x, 0, W), y = clamp(p.y, 0, H); return [x, W + y, W + H + W - x, LOOP - y][d.indexOf(Math.min(...d))]; };
const gapS = (a, b) => { let d = (b - a) % LOOP; if (d > LOOP / 2) d -= LOOP; if (d < -LOOP / 2) d += LOOP; return d; };
const makeFence = () => { const f = []; let s = 0; for (const [len, n] of [[W, 6], [H, 4], [W, 6], [H, 4]]) for (let i = 0; i < n; i++) { f.push({ s0: s, len: len / n, hp: 100, down: false, fall: 0, jolt: 0, side: at(s + 1).side, gate: f.length === 7, mid: at(s + len / n / 2) }); s += len / n; } return f; };
const panelAt = s => G.fence.find(f => s >= f.s0 && s < f.s0 + f.len) || G.fence[0];

// ---------- the lot ----------
const carBox = () => ({ x: G.car.x, y: G.car.y, w: 356, h: 60 });
const push = (o, r) => { // keep a circle out of the solid things; feet at o, boxes sit on their bottom edge
  let hit = null; for (const b of G.drive ? G.solid : [...G.solid, carBox()]) { const l = b.x - b.w / 2 - r, R = b.x + b.w / 2 + r, t = b.y - b.h - r * .6, d = b.y + r * .6; if (o.x > l && o.x < R && o.y > t && o.y < d) { const m = [o.x - l, R - o.x, o.y - t, d - o.y], i = m.indexOf(Math.min(...m)); if (i === 0) o.x = l; if (i === 1) o.x = R; if (i === 2) o.y = t; if (i === 3) o.y = d; hit = { b, i }; } } return hit;
};
const boxGap = (b, p) => Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.w / 2), Math.max(0, p.y - b.y, b.y - b.h - p.y));
const placeOf = st => st.at === 'car' ? carBox() : G.solid.find(b => b.id === st.at);
G.clearRoom = () => { };
G.inside = p => !!G.drive || !!G.road || (p.x > 5 && p.x < W - 5 && p.y > 5 && p.y < H - 1);
const build = name => {
  const L = G.level = LEVELS[name], r = G.rng((G.save.flags.runs = G.save.flags.runs || 1) * 31 + name.length * 7 + (G.tries = (G.tries || 0) + 1) * 101), sv = G.save;
  GROUND = document.createElement('canvas'); GROUND.width = GROUND0.width; GROUND.height = GROUND0.height; GROUND.getContext('2d').drawImage(GROUND0, 0, 0);
  const max = RULES.hp + (has('coat') ? 1 : 0);
  Object.assign(G, { r, time: 0, p: { ...L.start, aim: 1.5, face: 1, back: false, walk: 0, hp: max, max, safe: 0, swing: 0, cool: 0, kx: 0, ky: 0 }, gun: sv.gun, ammo: sv.ammo + (sv.gun && has('pockets') ? 8 : 0), hubs: RULES.hubs + (has('hubs') ? 2 : 0), hand: 'iron', carry: null, car: { x: L.car.x, y: L.car.y, up: !L.car.flipped, spin: 0 }, done: {}, prog: {}, drive: null, road: null, gen: null, pal: null, boss: null, card: 2.6, fence: makeFence(), crowd: [], zs: [], fly: [], words: [], rings: [], bits: [], shots: [], booms: [], kills: 0, fell: 0, lost: null, work: 0, tickT: 0, moan: 4, beat: 0, lure: null,
    solid: L.solid.map(b => ({ ...b })), items: L.items.map(([n, x, y, note]) => ({ n, x, y, note })), bodies: L.bodies.map(([x, y, look, gives]) => ({ x, y, look, gives })) });
  if (!L.car.flipped) G.done.wheel = true;
  if (L.wear) for (const f of G.fence) f.hp = 100 - r() * L.wear;
  for (let i = 0; i < L.crowd; i++) addCrowd(r() * LOOP);
  camX = G.p.x; camY = G.p.y - 110; const g = GROUND.getContext('2d'); g.save(); g.translate(M, M); g.lineCap = g.lineJoin = 'round';
  if (name === 'lot') { for (const o of [0, 74]) line(g, Array.from({ length: 24 }, (_, i) => [W - 10 - i * 27, 385 + o * .7 + Math.sin(i / 23 * 5) * (18 + i * 1.6)]), 16, 'rgba(45,38,42,.33)', .8); splat(g, 800, 372, 50, '#3b3230', 12); } L.paint?.(g);
  for (const b of G.bodies) { splat(g, b.x, b.y, 60, '#8e1b18', 14); lay(g, ART.z[b.look][0][1], b.x, b.y, 1); } g.restore();
};
for (const n of Object.keys(LEVELS)) G.rooms[n] = () => { if (n === 'lot') G.save.flags.runs = (G.save.flags.runs || 0) + 1; build(n); if (G.save.owe) return pickPerk(n); if (LEVELS[n].talk) UI.say(LEVELS[n].talk); };
const lay = (c, spr, x, y, f) => { c.save(); c.translate(x, y); c.rotate(f * Math.PI / 2); c.drawImage(spr, -65, -78, 130, 160); c.restore(); };
const addCrowd = s => G.crowd.push({ s, ts: s, loud: 0, out: 24 + (G.r() * 3 | 0) * 24 + G.r() * 8, off: (G.r() - .5) * 300, v: 62 + G.r() * 40, heat: 0, look: G.r() * 8 | 0, kind: G.r() < .1 ? 'run' : G.r() < .1 ? 'big' : G.r() < (G.level.scream || 0) ? 'scream' : '', t: G.r() * 4, hp: 0 });
const word = (x, y, t, size = 40, col = '#f1e6cf') => { G.words.push({ x, y, t, size, col, life: .9, rot: (G.r() - .5) * .35 }); if (G.words.length > 14) G.words.shift(); };

// ---------- noise: everything loud goes through here ----------
const noise = (x, y, reach, text, size) => {
  G.rings.push({ x, y, r: reach, t: 0 }); if (text) word(x, y - 110, text, size || 34 + reach / 45);
  const s = toLoop({ x, y }); for (const z of G.crowd) { const q = at(z.s, z.out); if (Math.hypot(q.x - x, q.y - y) < reach && !(z.heat > 0 && reach < z.loud * .7)) { z.loud = reach; z.ts = s + z.off * (.4 + G.r() * .6); z.heat = Math.max(z.heat, RULES.calm * (.7 + G.r() * .5)); } }
};
const thud = (len, f, vol) => { const c = S.ctx; if (!c || G.manual) return; const b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const n = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); n.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = vol; n.connect(q).connect(g).connect(S.sfx); n.start(); };
const clang = () => { [1870, 2430, 3110].forEach(f => S.tone(f, .5, 'square', f * .98, .05)); thud(.1, 5000, .3); };
const moan = v => { const f = 70 + Math.random() * 60; S.tone(f, .9, 'sawtooth', f * (.6 + Math.random() * .7), v); };

// ---------- fighting ----------
const target = reach => { let b = null, d = reach; for (const z of G.zs) { const q = near(z, G.p); if (q < d) { d = q; b = z; } } return b; };
const hurt = (z, dmg, a, kick) => {
  z.hp -= dmg; z.kx = Math.cos(a) * kick; z.ky = Math.sin(a) * kick; z.stun = z.kind === 'boss' ? 0 : .4; if (z.kind === 'boss') z.kx = z.ky = 0; else z.wind = 0; const g = GROUND.getContext('2d'); g.save(); g.translate(M, M); splat(g, z.x + Math.cos(a) * 30, z.y + Math.sin(a) * 20, 20 + dmg * 5, '#8e1b18', 7);
  if (z.hp <= 0) { G.kills++; if (z.kind === 'boss') { shake = 20; word(z.x, z.y - 150, 'TIMBERRR', 90, '#e5b32e'); G.boss = 'dead'; } splat(g, z.x, z.y, 40, '#8e1b18', 10); lay(g, spr(z)[0][z.look % 4], z.x, z.y, Math.cos(a) < 0 ? -1 : 1); if (G.r() < .1) G.items.push({ n: 'ammo', x: clamp(z.x, 40, W - 40), y: clamp(z.y, 40, H - 40) }); } g.restore();
  for (let i = 0; i < 7; i++) G.bits.push({ x: z.x, y: z.y, z: 70, vx: Math.cos(a) * 160 + jit(130), vy: Math.sin(a) * 110 + jit(80), vz: 90 + ar() * 160, t: .6, s: 3 + ar() * 5 });
};
const drop = () => { if (G.carry) { G.items.push({ n: G.carry, x: clamp(G.p.x, 40, W - 40), y: clamp(G.p.y, 40, H - 20) }); G.carry = null; S.land(); } };
const HANDS = () => ['iron', ...(G.gun ? ['gun'] : []), 'hub'];
const attack = (aim, spot) => {
  const p = G.p; if (p.cool > 0) { p.next = { aim, spot, t: .35 }; return; } p.next = null; if (G.carry) { drop(); p.cool = .25; return; } p.aim = aim;
  if (G.hand === 'iron') {
    p.swing = .22; p.cool = .5; p.kx += Math.cos(aim) * 90; p.ky += Math.sin(aim) * 90; S.tone(300, .09, 'sine', 120, .15); let n = 0;
    for (const z of [...G.zs].sort((a, b) => near(a, p) - near(b, p))) { if (n > (has('sweep') ? 3 : 1)) break; const d = near(z, p), a = Math.atan2(z.y - p.y, z.x - p.x); if (d < (z.kind === 'boss' ? 115 : 90) + (has('reach') ? 32 : 0) && (d < 34 || Math.abs(angDiff(aim, a)) < 1.05)) { hurt(z, 1, a, z.kind === 'big' ? 180 : 430); n++; } }
    for (const b of G.solid) if (b.n === 'tank' && !(b.fuse > 0)) { const y = b.y - 12, d = Math.hypot(b.x - p.x, y - p.y); if (d < 100 && Math.abs(angDiff(aim, Math.atan2(y - p.y, b.x - p.x))) < 1) { b.fuse = 1.6; clang(); word(b.x, b.y - 100, 'HISSSS', 44, '#e5b32e'); } }
    if (n) { shake = 5; thud(.14, 900, .7); noise(p.x, p.y, 190); word(p.x + Math.cos(aim) * 60, p.y - 90 + Math.sin(aim) * 40, pick(['THOK', 'KRUNCH', 'BAP', 'WHUD']), 34, '#e5b32e'); }
  } else if (G.hand === 'gun') {
    if (!G.ammo) { S.tone(900, .04, 'square', 700, .1); p.cool = .3; word(p.x, p.y - 130, 'click', 26); return; }
    G.ammo--; p.cool = .34; shake = 9; thud(.3, 3200, 1); S.tone(160, .16, 'square', 50, .3); let best = null, d = 760; for (const z of G.zs) { const q = near(z, p), a = Math.atan2(z.y - p.y, z.x - p.x); if (q < d && Math.abs(angDiff(aim, a)) * q < 34) { d = q; best = z; } }
    const tk = G.solid.find(b => { if (b.n !== 'tank') return; const q = Math.hypot(b.x - p.x, b.y - 12 - p.y); return q < d && Math.abs(angDiff(aim, Math.atan2(b.y - 12 - p.y, b.x - p.x))) * q < 34; }); if (tk) { best = null; tk.fuse = .01; d = near(tk, p); }
    G.shots.push({ x: p.x, y: p.y - 72, a: aim, d, t: .08 }); if (best) hurt(best, 3, aim, 300); noise(p.x, p.y, 1050, 'BLAM');
  } else {
    if (!G.hubs) { word(p.x, p.y - 130, 'none left', 26); p.cool = .3; return; } G.hubs--; p.cool = .4; const l = Math.min(780, spot ? Math.hypot(spot.x - p.x, spot.y - p.y) : 600);
    const tx = clamp(p.x + Math.cos(aim) * l, 40, W - 40), ty = clamp(p.y + Math.sin(aim) * l, 30, H - 25); const e = { x: tx, y: ty }; push(e, 24); G.fly.push({ x0: p.x, y0: p.y, tx: e.x, ty: e.y, t: 0, len: .35 + Math.hypot(tx - p.x, ty - p.y) / 1100 }); S.tone(500, .2, 'sine', 900, .08); if (!G.hubs) G.hand = 'iron';
  }
};

const boom = b => {
  G.solid.splice(G.solid.indexOf(b), 1); G.booms.push({ x: b.x, y: b.y, t: 0 }); shake = 24; thud(.8, 1100, 1.4); S.tone(90, .7, 'sawtooth', 30, .4); word(b.x, b.y - 120, 'BOOM', 110, '#e5b32e');
  for (const z of [...G.zs]) if (near(z, b) < 230) hurt(z, z.kind === 'boss' ? 9 : 8, Math.atan2(z.y - b.y, z.x - b.x), 500); if (near(G.p, b) < 165 && G.p.safe <= 0) bite(b, Math.atan2(G.p.y - b.y, G.p.x - b.x), 'OW'); if (G.mode !== 'play') return;
  for (const f of G.fence) if (!f.down && Math.hypot(f.mid.x - b.x, f.mid.y - b.y) < 220 && (f.hp -= 45) <= 0) fall(f); for (const z of [...G.crowd]) { const q = at(z.s, z.out); if (Math.hypot(q.x - b.x, q.y - b.y) < 230) { G.crowd.splice(G.crowd.indexOf(z), 1); G.kills++; } }
  for (const o of G.solid) if (o.n === 'tank' && near(o, b) < 260) o.fuse = .2; noise(b.x, b.y, 1700); const g = GROUND.getContext('2d'); g.save(); g.translate(M, M); splat(g, b.x, b.y, 110, '#3b3230', 22); g.restore();
};

// ---------- what E does ----------
const holdJob = (dt, label, len, get, set, loud, sound) => { // progress stays if you let go
  const v = get(); UI.prompt(`${label}`); G.work = v / len; if (!(I.k.use || I.hit.use)) { G.tickT = 0; return; }
  set(Math.min(len, v + dt)); G.p.busy = true; if ((G.tickT -= dt) <= 0) { G.tickT = .75; loud && noise(G.p.x, G.p.y, loud, sound, 34); thud(.12, 1400, .5); S.tone(150 + v * 18, .16, 'sawtooth', 110, .12); }
};
const TAKE = { jack: 'Take the jack', wheel: 'Pick up the wheel', gas: 'Take the gas can', fuse: 'Take the fuse', cutters: 'Take the bolt cutters', battery: 'Pick up the battery' };
const open = st => !G.done[st.id] && (st.after || []).every(k => G.done[k]);
const finish = st => { G.done[st.id] = true; if (st.item) G.carry = null; S.good(); st.fin?.(); };
const useThings = dt => {
  const p = G.p, c = G.car, fast = has('quick') ? .67 : 1, hush = has('quiet') ? .67 : 1; let need = ''; G.work = 0; p.busy = false; UI.prompt('');
  if (G.pal?.down && near(G.pal, p) < 70) return holdJob(dt, 'Hold to get Mags up', 2.5 * fast, () => G.pal.up || 0, v => { G.pal.up = v; if (v >= 2.5 * fast) { Object.assign(G.pal, { down: false, hp: 3, up: 0, safe: 2 }); word(G.pal.x, G.pal.y - 130, 'RUDE', 40, '#e5b32e'); } }, 0);
  if (!c.spin) for (const st of G.level.steps) if (st.at && open(st)) {
    const b = placeOf(st); if (boxGap(b, p) > 46) continue; if (st.item ? G.carry !== st.item : G.carry) { if (st.item) need ||= `Needs the ${st.item}`; continue; } if (st.when && !st.when()) { need = st.no; continue; }
    const len = st.len * fast; return holdJob(dt, st.label, len, () => (G.prog[st.id] || 0) * len, v => { G.prog[st.id] = v / len; if (v >= len - 1e-6) finish(st); }, st.loud * hush, st.say);
  }
  const g = G.gen && G.solid.find(b => b.id === 'gen'); if (g && !G.gen.on && !G.carry && boxGap(g, p) < 46) return holdJob(dt, 'Hold to restart the generator', 2 * fast, () => G.gen.fix || 0, v => { G.gen.fix = v; if (v >= 2 * fast) G.gen = { on: true, hp: 1, t: 0 }; }, 400 * hush, 'CHUG');
  const sp = !G.carry && G.solid.find(b => b.n === 'speaker' && near(b, p) < 66); if (sp && !(sp.rest > 0)) return holdJob(dt, 'Hold to turn the speaker on', .6, () => sp.set || 0, v => { sp.set = v; if (v >= .6) { sp.set = 0; sp.on = 12; sp.rest = 42; sp.t = 0; } }, 0); if (sp) need = sp.on > 0 ? 'Loud, isn’t it' : 'It needs a minute';
  const it = G.items.filter(i => near(i, p) < 58).sort((a, b) => near(a, p) - near(b, p))[0], b = G.bodies.find(q => !q.done && near(q, p) < 70);
  if (!G.carry && it && TAKE[it.n]) { UI.prompt(TAKE[it.n]); if (I.hit.use) { G.items.splice(G.items.indexOf(it), 1); G.carry = it.n; S.blip(); } return; }
  if (it?.n === 'paper') { UI.prompt('Read the note'); if (I.hit.use) { G.items.splice(G.items.indexOf(it), 1); I.k = {}; UI.say([['A note, in marker', NOTES[it.note]]]); } return; }
  if (b) return holdJob(dt, 'Hold to search the body', 1, () => b.t || 0, v => { b.t = v; if (v >= 1) { b.done = true; S.good(); if (b.gives === 'keys') { G.done.keys = true; word(b.x, b.y - 80, 'CAR KEYS', 40, '#e5b32e'); } else { const had = G.gun; G.gun = true; G.ammo += RULES.ammo; if (!had) G.hand = 'gun'; word(b.x, b.y - 80, had ? '+8 ROUNDS' : 'PISTOL', 40, '#e5b32e'); } } }, 0);
  const f = panelAt(toLoop(p)), fd = [p.y, W - p.x, H - p.y, p.x][f.side];
  if (!G.carry && fd < 70 && f.hp < 96 && f.fall >= (f.down ? 1 : 0)) return holdJob(dt, f.down ? 'Hold to stand the fence back up' : 'Hold to prop the fence', 100, () => f.hp, v => { f.hp = Math.min(100, f.hp + dt * RULES.mend * (has('ties') ? 2 : 1)); if (f.down && f.hp >= 60) { f.down = false; S.good(); word(p.x, p.y - 120, 'SHUNK', 40, '#e5b32e'); } }, 0);
  if (need) UI.prompt(need, '!');
  if (G.carry && I.hit.use) drop();
};
const go = () => { G.drive = { v: 60 }; UI.prompt(''); noise(G.car.x, G.car.y, 2000, 'VROOOM', 90); S.tone(60, 1.4, 'sawtooth', 190, .3); G.p.safe = 99; UI.goal('Drive! Up and down to steer'); };

// ---------- the crowd, the fence and the ones that get in ----------
const spr = z => z.kind === 'run' ? ART.run : z.kind === 'big' ? ART.big : z.kind === 'scream' ? ART.scream : z.kind === 'boss' ? ART.boss : ART.z[z.look];
const let_in = (z, f) => { G.crowd.splice(G.crowd.indexOf(z), 1); const q = at(z.s, 8); G.zs.push({ x: clamp(q.x, 14, W - 14), y: clamp(q.y, 14, H - 8), look: z.look, kind: z.kind, hp: z.kind === 'big' ? 6 : z.kind === 'run' || z.kind === 'scream' ? 1 : 2 + (G.r() < .4), v: z.kind === 'run' ? 178 : z.kind === 'big' ? 58 : 82 + G.r() * 34, t: G.r() * 4, stun: .3 + G.r() * .5, kx: 0, ky: 0, wind: 0, face: 1 }); };
const fall = f => { f.down = true; f.hp = 0; G.fell++; shake = 14; thud(.5, 1800, 1); clang(); word(f.mid.x, f.mid.y - 60, 'KRASH', 74, '#cf3b30'); };
const runCrowd = dt => {
  const want = lerp(G.level.crowd, G.level.max, clamp(G.time / 360, 0, 1)); if (G.crowd.length + G.zs.length < want && G.r() < dt * 1.2) addCrowd(G.r() * LOOP);
  for (const f of G.fence) { f.load = 0; f.wait = (f.wait || 0) - dt; f.jolt = Math.max(0, f.jolt - dt * 3); f.fall = clamp(f.fall + (f.down ? dt * 3.5 : -dt * 4), 0, 1); }
  for (const z of [...G.crowd]) {
    const d = gapS(z.s, z.ts), hot = z.heat > 0; z.t += dt * (hot ? 7 : 2.5); z.heat -= Math.abs(d) < 30 ? dt : 0; z.move = Math.abs(d) > 8;
    if (z.move) z.s = (z.s + Math.sign(d) * Math.min(Math.abs(d), (hot ? z.v * (z.kind === 'run' ? 1.8 : 1.25) : 14) * dt) + LOOP) % LOOP; else if (!hot && G.r() < dt * .12) z.ts = z.s + (G.r() - .5) * 260;
    const f = panelAt(z.s); z.press = hot && Math.abs(d) < 160; if (f.down && f.fall > .7) { if (G.zs.length < RULES.maxIn && f.wait <= 0 && (hot ? Math.abs(d) < 160 : G.r() < dt * .4)) { f.wait = (G.level.trickle || RULES.trickle) * (.6 + G.r() * .8); let_in(z, f); } } else if (z.press) f.load += z.kind === 'big' ? 3 : 1;
  }
  for (const f of G.fence) if (!f.down && f.load) { f.hp -= f.load * RULES.press * dt; if (G.r() < dt * f.load * .35) { f.jolt = 1; if (Math.hypot(f.mid.x - G.p.x, f.mid.y - G.p.y) < 800) thud(.08, 2600, .12); } if (f.hp <= 0) fall(f); }
};
const runInside = dt => {
  const p = G.p; for (const z of G.zs) {
    z.t += dt * (z.kind === 'run' ? 11 : 6); z.x += z.kx * dt; z.y += z.ky * dt; z.kx *= Math.exp(-dt * 7); z.ky *= Math.exp(-dt * 7); if (z.stun > 0) { z.stun -= dt; push(z, 18); z.x = clamp(z.x, 12, W - 12); z.y = clamp(z.y, 12, H - 6); continue; }
    if (z.kind === 'boss') { bossTick(z, dt); continue; }
    const pal = G.pal && !G.pal.down && near(z, G.pal) < near(z, p), v = pal ? G.pal : p, d = near(z, v); if (z.kind === 'scream' && (z.cry = (z.cry ?? 1) - dt) < 0 && d < 520) { z.cry = 7; z.stun = 1; noise(z.x, z.y, 1300, 'EEEEEE', 64); S.tone(900, .9, 'sawtooth', 1500, .12); continue; }
    const gb = G.gen?.on && G.solid.find(b => b.id === 'gen'), atGen = gb && d > 240 && near(z, gb) < 620; if (gb && boxGap(gb, z) < 50) G.gen.bite = true;
    const lured = atGen || G.lure && d > 150 && near(z, G.lure) < 1000, q = atGen ? { x: gb.x, y: gb.y + 24 } : lured ? G.lure : v, a = Math.atan2(q.y - z.y, q.x - z.x), l = near(z, q);
    if (z.wind > 0) { if ((z.wind -= dt) <= 0) { z.stun = .5; if (d < 66 && !G.drive) { if (pal) palBite(z); else if (p.safe <= 0) bite(z, a); } } }
    else if (!lured && d < 50) { z.wind = .36; moan(.12); }
    else if (l > 26) { let mx = Math.cos(a), my = Math.sin(a); if (z.slip > 0) { z.slip -= dt; mx = z.sx; my = z.sy; } z.x += mx * z.v * dt; z.y += my * z.v * dt; if (Math.abs(mx) > .15) z.face = Math.sign(mx); z.back = my < -.45; }
    for (const o of G.zs) if (o !== z) { const e = near(o, z); if (e < 34 && e > 0) { z.x += (z.x - o.x) / e * 40 * dt; z.y += (z.y - o.y) / e * 40 * dt; } }
    const h = push(z, 18); if (h && !(z.slip > 0) && d > 44) { const side = h.i < 2; const s = side ? [0, (h.b.y - h.b.h / 2 < q.y ? 1 : -1)] : [(h.b.x < q.x ? 1 : -1), 0]; [z.sx, z.sy] = s; z.slip = .5; } // walk along the obstacle for a moment
    z.x = clamp(z.x, 12, W - 12); z.y = clamp(z.y, 12, H - 6);
  }
  G.zs = G.zs.filter(z => z.hp > 0);
};
const palBite = z => { const m = G.pal; if (m.safe > 0) return; m.safe = 1.2; m.hp--; word(m.x, m.y - 120, 'OW! HEY!', 40, '#cf3b30'); if (m.hp <= 0) { m.down = true; m.up = 0; word(m.x, m.y - 150, 'MAGS IS DOWN', 56, '#cf3b30'); S.bad(); } };
const bossTick = (z, dt) => { // walks, winds up, then runs in a straight line until something stops him
  const p = G.p, a = Math.atan2(p.y - z.y, p.x - z.x), d = near(z, p); z.t += dt * (z.run > 0 ? 14 : 5); z.cd = (z.cd ?? 2) - dt; if (z.dazed > 0) { z.dazed -= dt; return; }
  if (z.wind > 0) { if ((z.wind -= dt) <= 0) { z.run = 1.15; S.tone(80, .8, 'sawtooth', 140, .2); } return; }
  if (z.run > 0) { z.run -= dt; const x = z.x += Math.cos(z.dir) * 560 * dt, y = z.y += Math.sin(z.dir) * 560 * dt, h = push(z, 30); z.x = clamp(z.x, 30, W - 30); z.y = clamp(z.y, 30, H - 14); if (d < 80 && p.safe <= 0 && !G.drive) bite(z, z.dir); for (const o of G.zs) if (o !== z && near(o, z) < 60 && !(o.stun > 0)) hurt(o, 2, z.dir + jit(.6), 500); if (h || Math.hypot(x - z.x, y - z.y) > 1) { z.run = 0; z.dazed = 2.2; shake = 16; thud(.4, 900, 1); word(z.x, z.y - 190, 'BONK', 70, '#e5b32e'); if (h?.b.n === 'tank') h.b.fuse = .01; noise(z.x, z.y, 500); } return; }
  if (z.cd < 0 && d < 700) { z.cd = 3.5; z.wind = .85; z.dir = a; z.face = Math.sign(Math.cos(a)) || 1; word(z.x, z.y - 200, 'HRRRNGH', 48); moan(.3); return; } if (d < 70 && p.safe <= 0 && !G.drive) bite(z, a); z.x += Math.cos(a) * 74 * dt; z.y += Math.sin(a) * 74 * dt; z.face = Math.sign(Math.cos(a)) || 1; z.back = Math.sin(a) < -.6; push(z, 30); z.x = clamp(z.x, 30, W - 30); z.y = clamp(z.y, 30, H - 14);
};
const machines = dt => { // generator, speakers, Mags, the bridge, lit propane
  const g = G.gen; if (g?.on) { const b = G.solid.find(q => q.id === 'gen'); if ((g.t -= dt) < 0) { g.t = 2.6; noise(b.x, b.y, 760, 'BRRRR', 34); S.tone(70, .5, 'sawtooth', 66, .1); } if (g.bite) { g.bite = false; g.hp -= dt / 5; } if (g.hp <= 0) { g.on = false; g.fix = 0; word(b.x, b.y - 110, 'POWER’S OUT', 60, '#cf3b30'); S.bad(); } }
  for (const b of [...G.solid]) { if (b.rest > 0) b.rest -= dt; if (b.on > 0) { b.on -= dt; if ((b.t -= dt) < 0) { b.t = 1.6; noise(b.x, b.y, 1450, pick(['LA LA LA', 'BADUM', 'WAH-WAH']), 46); [330, 392, 494].forEach((f, i) => S.tone(f, .4, 'square', f, .05)); } G.lure = { x: b.x, y: b.y + 20, t: .5 }; } if (b.fuse > 0 && (b.fuse -= dt) <= 0) { boom(b); if (G.mode !== 'play') return; } }
  const m = G.pal, wire = G.level.steps.find(s => s.id === 'wire'); if (m) { m.safe -= dt; if (!m.down) { const w = wire && open(wire), t = w || G.done.wire ? { x: G.car.x + 110, y: G.car.y + 28 } : { x: G.p.x - G.p.face * 60, y: G.p.y + 6 }, l = near(m, t), go = l > (w || G.done.wire ? 8 : 50); m.moving = go; if (go) { m.x += (t.x - m.x) / l * 215 * dt; m.y += (t.y - m.y) / l * 215 * dt; m.walk += dt * 9; if (Math.abs(t.x - m.x) > 6) m.face = Math.sign(t.x - m.x); push(m, 18); m.x = clamp(m.x, 20, W - 20); m.y = clamp(m.y, 20, H - 10); }
    if (w && l < 60) { const v = G.prog.wire = Math.min(1, (G.prog.wire || 0) + dt / wire.len); if ((m.t -= dt) < 0) { m.t = 1.3; noise(m.x, m.y, 540, 'ZZT', 32); S.tone(1200, .08, 'square', 300, .08); } if (v >= 1) { finish(wire); word(m.x, m.y - 130, 'GET IN', 60, '#e5b32e'); } } } }
  const low = G.level.steps.find(s => s.id === 'lower'); if (low && open(low)) { const was = G.prog.lower || 0, v = G.prog.lower = Math.min(1, was + dt / low.len); if (Math.floor(was * 14) !== Math.floor(v * 14)) { noise(1370, 700, 1900, 'WHOOP', 56); S.tone(420, .7, 'square', 800, .08); }
    if (was < .16 && v >= .16) { const f = G.fence[12]; if (!f.down) fall(f); G.boss = { x: f.mid.x, y: H - 30, look: 0, kind: 'boss', hp: 26, max: 26, v: 74, t: 0, stun: 0, kx: 0, ky: 0, wind: 0, face: 1 }; G.zs.push(G.boss); word(f.mid.x, H - 240, 'TOW CAP', 80, '#cf3b30'); } if (v >= 1) { finish(low); word(G.p.x, G.p.y - 170, 'BRIDGE IS DOWN', 60, '#e5b32e'); } }
};
const bite = (z, a, t) => { const p = G.p; p.hp -= 1; p.safe = 1.1; p.kx += Math.cos(a) * 420; p.ky += Math.sin(a) * 420; shake = 12; word(p.x, p.y - 120, t || 'CHOMP', 52, '#cf3b30'); S.bad(); thud(.2, 700, .8); drop(); const g = GROUND.getContext('2d'); g.save(); g.translate(M, M); splat(g, p.x, p.y, 26); g.restore(); if (p.hp <= 0) { UI.prompt(''); UI.dead('Shiny side down', `You lasted ${clock(G.time)} at ${G.level.name.toLowerCase()} and dropped ${G.kills} of them. ${G.level.tip || 'Try moving the crowd with a hubcap before you make noise.'}`); } };
const clock = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
const NAMES = { iron: 'Tire iron', gun: 'Pistol', hub: 'Hubcaps' };
const goals = () => G.level.steps.filter(st => st.id !== 'start' || G.level.steps.every(q => q === st || G.done[q.id]) || innerWidth > 600).map(st => { const v = G.prog[st.id]; return `<div>${G.done[st.id] ? `<s>${st.t}</s>` : st.t + (st.auto && v ? ` ${Math.floor(v * 100)}%` : '')}</div>`; }).join('');
const effects = dt => {
  for (const l of ['words', 'rings', 'bits', 'shots', 'fly', 'booms']) for (const o of G[l]) { if (l === 'words') o.life -= dt; else if (l === 'rings' || l === 'fly' || l === 'booms') o.t += dt; else o.t -= dt; if (l === 'bits') { o.x += o.vx * dt; o.y += o.vy * dt; o.z = Math.max(0, o.z + (o.vz -= 620 * dt) * dt); } }
  G.words = G.words.filter(w => w.life > 0); G.rings = G.rings.filter(w => w.t < .8); G.bits = G.bits.filter(w => w.t > 0); G.shots = G.shots.filter(w => w.t > 0); G.booms = G.booms.filter(w => w.t < .5); G.card -= dt;
};
const leave = () => { // through the gate: bank the stop and move on
  const sv = G.save; sv.kills += G.kills; sv.time += G.time; sv.gun = G.gun; sv.ammo = G.ammo; if (G.level.next !== 'end') return G.begin(G.level.next);
  const b = sv.best = Math.min(sv.best ?? 1e9, sv.time); UI.goal(''); UI.end('Shiny side up', `The bridge goes back up behind you. Mags has the map upside down and one good song on the radio. After that it’s just trees.</p><p>${clock(sv.time)} on the clock, ${sv.kills} of them dropped${G.boss === 'dead' ? ', Tow Cap included' : '. Tow Cap is still back there, being angry at a fence'}. Best run ${clock(b)}.`);
};

G.tick = dt => {
  if (G.road) return roadTick(dt);
  const p = G.p, c = G.car, a = I.axes(); p.safe -= dt; p.cool -= dt; if (p.next && (p.next.t -= dt) < 0) p.next = null; if (p.next && p.cool <= 0 && !G.drive) attack(p.next.aim, p.next.spot); p.swing = Math.max(0, p.swing - dt); shake *= Math.exp(-dt * 9);
  effects(dt);
  for (const f of G.fly) if (f.t >= f.len) { G.items.push({ n: 'hub', x: f.tx, y: f.ty }); noise(f.tx, f.ty, 1500, 'CLANG', 58); clang(); G.lure = { x: f.tx, y: f.ty, t: 7 }; } G.fly = G.fly.filter(f => f.t < f.len); if (G.lure && (G.lure.t -= dt) < 0) G.lure = null;
  if (G.drive) { // the payoff: through the gate
    const d = G.drive; d.v = Math.min(640, d.v + 330 * dt); c.x += d.v * dt; c.y = clamp(c.y + a.y * 170 * dt, 300, 480); p.x = c.x; p.y = c.y; p.busy = false;
    for (const z of G.zs) if (Math.abs(z.x - c.x) < 200 && z.y > c.y - 90 && z.y < c.y + 24) { hurt(z, 9, -.4, 500); shake = 7; word(z.x, z.y - 90, 'SPLAT', 48, '#cf3b30'); thud(.15, 700, .8); }
    const f = G.fence.find(f => f.gate); if (c.x > W - 190 && !f.down) { G.lost = G.fell; fall(f); } if (c.x > W + 420) return leave();
  } else {
    const sp = RULES.speed * (has('boots') ? 1.15 : 1) * (G.carry === 'wheel' || G.carry === 'battery' ? .66 : G.carry ? .82 : 1) * (p.busy ? 0 : 1); p.x += (a.x * sp + p.kx) * dt; p.y += (a.y * sp * .9 + p.ky) * dt; p.kx *= Math.exp(-dt * 9); p.ky *= Math.exp(-dt * 9); push(p, 20); p.x = clamp(p.x, 24, W - 24); p.y = clamp(p.y, 26, H - 14);
    p.moving = Math.hypot(a.x, a.y) > .15 && !p.busy; if (p.moving) p.walk += dt * 9;
    const mouse = I.pointer && !I.touch && !G.manual ? { x: (I.pointer.x * px - view.width / 2) / k + camX, y: (I.pointer.y * px - view.height / 2) / k + camY + 55 } : null;
    if (mouse) p.aim = Math.atan2(mouse.y - p.y, mouse.x - p.x); else if (p.moving) p.aim = Math.atan2(a.y, a.x);
    if (I.hit.swap) { const h = HANDS(); G.hand = h[(h.indexOf(G.hand) + 1) % h.length]; p.cool = Math.min(p.cool, .1); p.next = null; S.blip(); } if (I.hit.w1) G.hand = 'iron'; if (I.hit.w2 && G.gun) G.hand = 'gun'; if (I.hit.w3) G.hand = 'hub';
    if ((I.k.fire || I.hit.fire) && mouse && (G.hand === 'iron' || I.hit.fire)) attack(p.aim, mouse);
    if (I.hit.jump || I.k.jump && G.hand === 'iron') { const z = G.hand !== 'hub' && target(G.hand === 'gun' ? 760 : 150); attack(z ? Math.atan2(z.y - p.y, z.x - p.x) : p.aim, G.hand === 'hub' ? mouse : null); }
    if (Math.abs(Math.cos(p.aim)) > .2) p.face = Math.sign(Math.cos(p.aim)); p.back = Math.sin(p.aim) < -.5;
    for (const i of [...G.items]) if (near(i, p) < 36) { const take = i.n === 'hub' ? (G.hubs++, 1) : i.n === 'ammo' ? (G.ammo += 5, 1) : i.n === 'aid' && p.hp < p.max ? (p.hp = Math.min(p.max, p.hp + 2), 1) : 0; if (take) { G.items.splice(G.items.indexOf(i), 1); S.good(); word(p.x, p.y - 130, { hub: 'hubcap', ammo: '+5 rounds', aid: 'patched up' }[i.n], 28); } }
    if (c.spin && c.spin < 1) { c.spin = Math.min(1, c.spin + dt * .95); if (c.spin >= 1) { c.up = true; c.spin = 0; shake = 22; thud(.7, 1500, 1); clang(); noise(c.x, c.y, 2000, 'WHAM', 96); } }
    useThings(dt); if (G.mode !== 'play') return; machines(dt); if (G.mode !== 'play') return;
  }
  runCrowd(dt); runInside(dt); if (G.mode !== 'play') return;
  if ((G.moan -= dt) < 0) { G.moan = .8 + G.r() * 3.5; moan(.05 + G.zs.length * .006); } if ((G.beat -= dt) < 0) { const n = G.zs.length; G.beat = n ? Math.max(.24, .55 - n * .02) : 1.1; S.tone(n ? 62 : 49, .22, 'sine', 40, .5, 'music'); if (n > 3) S.tone(98 + (G.time * 2 | 0) % 3 * 12, .1, 'sawtooth', 90, .08, 'music'); }
  if (!G.drive) UI.goal(goals());
  UI.info(`<div class="hp">${Array.from({ length: p.max }, (_, i) => `<i class="${i < p.hp ? 'on' : ''}"></i>`).join('')}</div>${HANDS().map(h => `<span class="${h === G.hand ? 'sel' : ''}">${NAMES[h]}${h === 'gun' ? ' ' + G.ammo : h === 'hub' ? ' ' + G.hubs : ''}</span>`).join('')}`);
};

// ---------- drawing ----------
const put = (s, x, y, w = s.w, h = s.h) => X.drawImage(s, x - w / 2, y - h + 8, w, h);
const stand = (s, x, y, face, sc = 1) => { X.save(); X.translate(x, y); X.scale(face * sc, sc); X.drawImage(s, -65, -150, 130, 160); X.restore(); };
const shadow = (x, y, w, h = w * .3) => { X.fillStyle = 'rgba(30,22,34,.32)'; X.beginPath(); X.ellipse(x, y, w, h, 0, 0, TAU); X.fill(); };
const UPV = [[0, -1, .08, .75], [.22, -1, -.95, -.12], [0, -1, .3, -.55], [-.22, -1, .95, -.12]]; // which way each side stands, and which way it falls
const drawFence = f => {
  const a = at(f.s0), sc = f.len / FW, v = UPV[f.side], j = still ? 0 : f.jolt * Math.sin(G.time * 60) * .05, t = f.fall > 0 ? f.fall ** 2 : (1 - f.hp / 100) * .16, vx = lerp(v[0], v[2], t) + j + (f.down ? 0 : (1 - f.hp / 100) * .12 * (f.side % 2 ? 0 : 1)), vy = lerp(v[1], v[3], t);
  const [ux, uy, ox, oy] = [[sc, 0, a.x, a.y], [0, sc, a.x, a.y], [sc, 0, a.x - f.len, a.y], [0, sc, a.x, a.y - f.len]][f.side];
  X.save(); X.transform(ux, uy, -vx, -vy, ox, oy); X.drawImage(ART.fence[f.gate ? 1 : 0], -10, -FH - 14, FW + 20, FH + 20); X.restore();
};
const drawCar = () => {
  const c = G.car, s = c.spin; if (!G.drive || G.road) shadow(c.x, c.y - 26, 200, 46); X.save(); X.translate(c.x, c.y); if (!G.drive && !G.road && G.p.y < c.y - 50 && G.p.y > c.y - 175 && Math.abs(G.p.x - c.x) < 190) X.globalAlpha = .5; // see yourself behind it
  if (s > 0) { const e = s * s, up = e > .5; X.translate(0, -Math.sin(e * Math.PI) * 60); X.scale(1, Math.max(.12, Math.abs(Math.cos(e * Math.PI)))); if (up) X.drawImage(ART.up[0], -200, -196, 420, 220); else X.drawImage(ART.down, -210, -214, 420, 240); }
  else if (!c.up) { X.rotate(G.prog.flip ? Math.sin(G.prog.flip * 80) * .006 - G.prog.flip * .07 : 0); X.drawImage(ART.down, -210, -214, 420, 240); }
  else { if ((G.drive || G.road) && !still) X.translate(0, Math.sin(G.time * 50) * 2); if (!G.done.wheel) X.rotate(-.035); X.drawImage(ART.up[G.done.wheel ? 1 : 0], -200, -196, 420, 220); } X.restore();
};
const iron = (x, y, a, len = 58) => { X.save(); X.translate(x, y); X.rotate(a); X.lineCap = 'round'; for (const [w, col] of [[10, INK], [5, '#b9b6ae']]) { X.lineWidth = w; X.strokeStyle = col; X.beginPath(); X.moveTo(0, 0); X.lineTo(len, 0); X.lineTo(len + 9, 9); X.stroke(); } X.restore(); };
const drawYou = () => {
  const p = G.p, c = Math.cos(p.aim), s = Math.sin(p.aim), hx = p.x + c * 20, hy = p.y - 62 + s * 10; if (p.safe > 0 && !still && (p.safe * 12 | 0) % 2) X.globalAlpha = .45; shadow(p.x, p.y, 26);
  const f = p.moving ? (p.walk | 0) % 4 : p.busy ? (G.time * 8 | 0) % 2 * 2 + 1 : 0, held = () => { if (G.carry) return put(ART[G.carry], p.x + p.face * 6, p.y - 34); if (p.busy) return iron(p.x + p.face * 22, p.y - 60, .8 + Math.sin(G.time * 16) * .5, 40); if (G.hand === 'iron') { const q = p.swing > 0 ? p.aim + (p.swing / .22 - .5) * -2.4 * p.face : p.aim - .7 * p.face; iron(hx, hy, q); if (p.swing > 0) { X.strokeStyle = '#f1e6cf'; X.lineWidth = 7; X.beginPath(); X.arc(p.x, p.y - 58, 84, p.aim - 1, p.aim + 1); X.stroke(); X.strokeStyle = INK; X.lineWidth = 2; X.stroke(); } } else if (G.hand === 'gun') { X.save(); X.translate(hx, hy); X.rotate(p.aim); X.scale(1, p.face); X.fillStyle = '#4a4c55'; X.strokeStyle = INK; X.lineWidth = 3; X.beginPath(); X.rect(0, -7, 30, 9); X.rect(0, 0, 9, 15); X.fill(); X.stroke(); X.restore(); } else if (G.hubs) X.drawImage(ART.hub, hx - 22, hy - 20, 44, 34); };
  if (p.back) held(); stand(ART.you[p.back ? 1 : 0][f], p.x, p.y, p.face); if (!p.back) held(); X.globalAlpha = 1;
};
const drawZ = (z, x, y, face, back, press) => { const f = (z.t | 0) % 4, big = z.kind === 'boss' ? 1.62 : z.kind === 'big' ? 1.22 : 1; if (z.kind === 'boss' && z.wind > 0) { X.strokeStyle = 'rgba(207,59,48,.6)'; X.lineWidth = 46; X.lineCap = 'butt'; X.beginPath(); X.moveTo(x, y - 20); X.lineTo(x + Math.cos(z.dir) * 640, y - 20 + Math.sin(z.dir) * 640); X.stroke(); X.lineCap = 'round'; } shadow(x, y, 25 * big); const lean = z.wind > 0 ? 8 : press && !still ? Math.abs(Math.sin(z.t)) * 5 : 0; stand(spr(z)[back ? 1 : 0][f], x + face * lean, y, face, big); };
G.draw = () => {
  if (!G.p?.hp && G.p?.hp !== 0) return; const p = G.p, vw = view.width / k, vh = view.height / k, w8 = G.mode === 'title' ? 1 : .12, fit = (v, lo, hi, s) => hi - lo < s ? (lo + hi) / 2 : clamp(v, lo + s / 2, hi - s / 2);
  const rd = G.road, cx = rd ? p.x + vw * .24 : fit(G.mode === 'title' ? 640 : p.x + (G.drive ? 160 : 0), -190, W + 190, vw), cy = rd ? 560 : fit(G.mode === 'title' ? 110 : p.y - 110, -640, H + 150, vh); camX = lerp(camX, cx, rd ? .3 : w8); camY = lerp(camY, cy, w8); const q = still ? 0 : shake, sx = q * Math.sin(G.time * 91), sy = q * Math.cos(G.time * 77);
  X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#0b0608'; X.fillRect(0, 0, view.width, view.height); X.setTransform(k, 0, 0, k, view.width / 2 - (camX + sx) * k, view.height / 2 - (camY + sy) * k); X.lineCap = X.lineJoin = 'round';
  const off = Math.min(wins.length, wins.length * clamp(G.time / 600, 0, .85) | 0); // the lights in the city go out as the night goes on
  if (rd) roadDraw(vw, vh); else {
  X.drawImage(GROUND, -M, -M); X.drawImage(CITY, -M, -110 - 620, W + 2 * M, 620); X.fillStyle = '#1c1720'; for (let i = 0; i < off; i++) { const v = wins[i * 7919 % wins.length]; X.fillRect(v[0] - M + 1, v[1] - 730 + 1, v[2] - 2, v[3] - 2); }
  X.fillStyle = '#17100f'; X.fillRect(-M, -113, W + 2 * M, 4);
  if (G.level === LEVELS.drivein) { X.drawImage(ART.screen, 480, -440, 620, 330); if (!still && Math.sin(G.time * 31) * Math.sin(G.time * 7) > .55) { X.fillStyle = 'rgba(23,16,15,.16)'; X.fillRect(500, -420, 580, 206); } }
  if (G.level === LEVELS.bridge) { const t = (G.prog.lower || 0) ** 2, vx = lerp(.12, 1, t), vy = lerp(-1, 0, t); X.save(); X.transform(0, 1, -vx, -vy, W + 100, 250); X.drawImage(ART.deck, 0, -320, 250, 320); X.restore(); }
  }
  const L = [], add = (y, f) => L.push([y, f]), seen = (x, y) => Math.abs(x - camX) < vw / 2 + 130 && y > camY - vh / 2 - 60 && y < camY + vh / 2 + 240;
  for (const f of G.fence) f.down && f.fall > .9 ? drawFence(f) : add([1, f.s0 - W + f.len, H + 1, LOOP - f.s0][f.side], () => drawFence(f));
  for (const z of G.crowd) { const o = at(z.s, z.out + (z.press ? -8 : 0) + (z.kind === 'big' ? 8 : 0)); if (seen(o.x, o.y)) add(o.y, () => drawZ(z, o.x, o.y, o.side === 1 ? -1 : o.side === 3 ? 1 : z.look % 2 ? 1 : -1, o.side === 2, z.press)); }
  for (const z of G.zs) if (seen(z.x, z.y)) add(z.y, () => drawZ(z, z.x, z.y, z.face, z.back));
  for (const b of G.solid) add(b.y, () => { shadow(b.x + 8, b.y - 4, b.w * .56, 16); const j = still ? 0 : b.fuse > 0 ? jit(3) : b.on > 0 || b.id === 'gen' && G.gen?.on ? Math.sin(G.time * 45) * 1.5 : 0; put(ART[b.n], b.x + j, b.y); if (b.fuse > 0) { X.fillStyle = '#f3c85a'; X.strokeStyle = INK; X.lineWidth = 3; X.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 15, a = i / 10 * TAU + G.time * 9; X.lineTo(b.x + Math.cos(a) * r, b.y - 84 + Math.sin(a) * r); } X.closePath(); X.fill(); X.stroke(); } if (b.id === 'gen' && G.gen?.on) { X.fillStyle = INK; X.fillRect(b.x - 52, b.y - 122, 104, 15); X.fillStyle = '#e5b32e'; X.fillRect(b.x - 48, b.y - 118, 96 * Math.max(0, G.gen.hp), 7); } });
  if (rd) for (const o of rd.o) if (seen(o.x, o.y)) add(o.y, () => { shadow(o.x, o.y - 6, o.w * .56, 18); if (o.n === 'down') X.drawImage(ART.down, o.x - 210, o.y - 214, 420, 240); else put(ART[o.n], o.x, o.y); });
  if (G.pal && !G.drive) add(G.pal.y, () => { const m = G.pal; shadow(m.x, m.y, 25); if (m.down) lay(X, ART.pal[0][0], m.x, m.y - 14, 1); else { if (m.safe > 0 && !still && (m.safe * 12 | 0) % 2) X.globalAlpha = .45; stand(ART.pal[G.done.battery && G.done.cut && !m.moving ? 1 : 0][m.moving ? (m.walk | 0) % 4 : 0], m.x, m.y, m.face); X.globalAlpha = 1; } });
  for (const i of G.items) add(i.y - (i.n === 'paper' ? 40 : 0), () => { shadow(i.x, i.y - 2, 22, 7); put(ART[i.n], i.x, i.y); if (near(i, p) < 260 && G.mode === 'play' && i.n !== 'hub') { const b = i.y - ART[i.n].h - 8 + (still ? 0 : Math.sin(G.time * 5) * 4); X.fillStyle = '#e5b32e'; X.strokeStyle = INK; X.lineWidth = 3; X.beginPath(); X.moveTo(i.x - 9, b); X.lineTo(i.x + 9, b); X.lineTo(i.x, b + 13); X.closePath(); X.stroke(); X.fill(); } });
  if (!rd && G.mode === 'play') for (const st of G.level.steps) if (st.at && st.at !== 'car' && open(st) && (!st.item || G.carry === st.item)) { const b = placeOf(st); add(b.y + .1, () => { const y = b.y - ART[b.n].h - 14 + (still ? 0 : Math.sin(G.time * 5) * 4); X.fillStyle = '#e5b32e'; X.strokeStyle = INK; X.lineWidth = 4; X.beginPath(); X.moveTo(b.x - 14, y); X.lineTo(b.x + 14, y); X.lineTo(b.x, y + 20); X.closePath(); X.stroke(); X.fill(); }); }
  add(G.car.y, drawCar); if (!G.drive && !rd) add(p.y, drawYou); L.sort((a, b) => a[0] - b[0]); for (const l of L) l[1]();
  for (const b of G.bits) { X.fillStyle = '#a3201c'; X.beginPath(); X.ellipse(b.x, b.y - b.z, b.s, b.s * .8, 0, 0, TAU); X.fill(); X.strokeStyle = INK; X.lineWidth = 1.2; X.stroke(); }
  for (const f of G.fly) { const t = f.t / f.len, x = lerp(f.x0, f.tx, t), y = lerp(f.y0, f.ty, t); shadow(x, y, 14); X.save(); X.translate(x, y - 60 * (1 - t) - Math.sin(t * Math.PI) * 170); X.rotate(t * 14); X.drawImage(ART.hub, -22, -20, 44, 34); X.restore(); }
  for (const b of G.booms) { const q = Math.min(1, b.t * 6), n = 18; for (const [r0, col] of [[215, '#cf3b30'], [160, '#e08a35'], [100, '#f3d98a']]) { X.globalAlpha = Math.min(1, (.5 - b.t) * 5); X.fillStyle = col; X.strokeStyle = INK; X.lineWidth = 5; X.beginPath(); for (let i = 0; i < n * 2; i++) { const r = r0 * q * (i % 2 ? .62 : 1 - (i % 5) * .05), a = i / n / 2 * TAU + r0; X.lineTo(b.x + Math.cos(a) * r, b.y - 40 + Math.sin(a) * r * .85); } X.closePath(); X.fill(); X.stroke(); } X.globalAlpha = 1; }
  for (const s of G.shots) { const c = Math.cos(s.a), n = Math.sin(s.a); X.strokeStyle = '#f3d98a'; X.lineWidth = 5; X.beginPath(); X.moveTo(s.x + c * 50, s.y + n * 50); X.lineTo(s.x + c * s.d, s.y + n * s.d); X.stroke(); X.fillStyle = '#f3c85a'; X.strokeStyle = INK; X.lineWidth = 3; X.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 30, a = i / 10 * TAU; X.lineTo(s.x + c * 56 + Math.cos(a) * r, s.y + 10 + n * 56 + Math.sin(a) * r); } X.closePath(); X.fill(); X.stroke(); }
  for (const r of G.rings) { X.globalAlpha = 1 - r.t / .8; X.strokeStyle = '#f1e6cf'; X.lineWidth = 6; X.setLineDash([34, 22]); X.beginPath(); X.ellipse(r.x, r.y, r.r * Math.min(1, r.t * 1.6), r.r * .8 * Math.min(1, r.t * 1.6), 0, 0, TAU); X.stroke(); X.setLineDash([]); X.globalAlpha = 1; }
  if (G.mode === 'title') return; X.textAlign = 'center';
  if (G.boss?.hp > 0) { const w = Math.min(420, vw - 60), x = camX - w / 2, y = camY + vh / 2 - 50; X.fillStyle = INK; X.fillRect(x - 5, y - 5, w + 10, 26); X.fillStyle = '#cf3b30'; X.fillRect(x, y, w * G.boss.hp / G.boss.max, 16); X.font = '900 30px "Londrina Solid", "Trebuchet MS", sans-serif'; X.lineWidth = 7; X.strokeStyle = INK; X.strokeText('TOW CAP', camX, y - 14); X.fillStyle = '#f1e6cf'; X.fillText('TOW CAP', camX, y - 14); }
  if (G.card > 0 && !rd && G.mode === 'play') { X.globalAlpha = Math.min(1, G.card * 3); X.font = '900 84px "Londrina Solid", "Trebuchet MS", sans-serif'; X.lineWidth = 20; X.strokeStyle = INK; const t = G.level.name.toUpperCase(), y = camY - vh * .16; X.strokeText(t, camX, y, vw - 60); X.fillStyle = '#e5b32e'; X.fillText(t, camX, y, vw - 60); X.globalAlpha = 1; }
  X.textAlign = 'center';
  if (G.work > 0 && !G.drive) { X.lineWidth = 13; X.strokeStyle = INK; X.beginPath(); X.arc(p.x, p.y - 160, 20, 0, TAU); X.stroke(); X.lineWidth = 7; X.strokeStyle = '#e5b32e'; X.beginPath(); X.arc(p.x, p.y - 160, 20, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(G.work, 0, 1)); X.stroke(); }
  for (const w of G.words) { const g = w.life > .8 ? 1.5 - (.9 - w.life) * 5 : 1; X.save(); X.translate(clamp(w.x, camX - vw / 2 + 110, camX + vw / 2 - 110), clamp(w.y - (.9 - w.life) * 26, camY - vh / 2 + 70, camY + vh / 2 - 40)); X.rotate(w.rot); X.scale(g, g); X.globalAlpha = Math.min(1, w.life * 4); X.font = `900 ${w.size}px "Londrina Solid", "Trebuchet MS", sans-serif`; X.lineWidth = w.size * .24; X.strokeStyle = INK; X.strokeText(w.t, 0, 0); X.fillStyle = w.col; X.fillText(w.t, 0, 0); X.restore(); }
  for (const f of G.fence) if (f.down || f.hp < 55) { // point at trouble you can't see
    const m = f.mid, l = camX - vw / 2 + 52, r = camX + vw / 2 - 52, t = camY - vh / 2 + 175, b = camY + vh / 2 - 60; if (m.x > l && m.x < r && m.y > t && m.y < b) continue; const x = clamp(m.x, l, r), y = clamp(m.y, t, b), a = Math.atan2(m.y - camY, m.x - camX);
    X.save(); X.translate(x, y); X.fillStyle = f.down ? '#cf3b30' : '#e5b32e'; X.strokeStyle = INK; X.lineWidth = 4; X.beginPath(); X.arc(0, 0, 25, 0, TAU); X.fill(); X.stroke(); X.save(); X.rotate(a); X.beginPath(); X.moveTo(31, -11); X.lineTo(46, 0); X.lineTo(31, 11); X.closePath(); X.fill(); X.stroke(); X.restore(); X.strokeStyle = INK; X.lineWidth = 3; X.beginPath(); for (const q of [-9, 0, 9]) { X.moveTo(q - 7, -12); X.lineTo(q + 7, 12); X.moveTo(q + 7, -12); X.lineTo(q - 7, 12); } X.stroke(); X.restore(); }
};
Object.assign(G.rooms, Object.fromEntries(['lot', 'road1', 'pumps', 'road2', 'drivein', 'road3', 'bridge'].map(n => { const f = G.rooms[n]; delete G.rooms[n]; return [n, f]; }))); // in the order you play them
build('lot'); for (const z of G.crowd) { z.s = z.ts = 350 + G.r() * 1000; z.press = true; } G.boot(); document.fonts?.ready.then(() => G.draw());
