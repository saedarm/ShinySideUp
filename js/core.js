// Core: shared state, random numbers, saves, sound, input and the main loop.
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const $ = s => document.querySelector(s);
const NAME = document.documentElement.dataset.game;
for (const k of ['dark', 'light', 'accent']) document.documentElement.style.setProperty('--' + k, PAL[k]);

// Everything the game knows lives on G, so a test can read it and drive it.
// mode is title, play, talk, pause or end. rooms holds one build function per room.
const G = window.G = { mode: 'title', ready: false, manual: false, rooms: {}, room: '', time: 0, rescues: 0, p: { x: 0, y: 0, z: 0 } };

// ---------- random numbers that repeat for the same seed ----------
G.rng = seed => { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- saves ----------
const store = { get(k) { try { return JSON.parse(localStorage.getItem(NAME + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(NAME + k, JSON.stringify(v)); } catch { } } };
const fresh = () => ({ v: 1, room: '', best: null, flags: {}, perks: [], gun: false, ammo: 0, owe: false, kills: 0, time: 0 });
G.load = () => { const s = store.get('-save'); return s && s.v === 1 ? { ...fresh(), ...s } : null; };   // missing fields get defaults, so old saves keep working
G.keep = () => store.set('-save', G.save);
G.save = G.load() || fresh();
G.set = { sfx: .7, music: .5, look: 1, mute: false, ...store.get('-settings') };
G.keepSettings = () => { store.set('-settings', G.set); S.level(); };

// ---------- timers that die with the room ----------
let timers = [];
G.after = (sec, fn) => timers.push({ t: sec, fn });
G.clearTimers = () => { timers = []; };

// ---------- sound ----------
const S = G.snd = {
  init() { if (this.ctx || !(window.AudioContext || window.webkitAudioContext)) return this.ctx?.resume(); this.ctx = new (window.AudioContext || window.webkitAudioContext)(); for (const k of ['sfx', 'music']) { this[k] = this.ctx.createGain(); this[k].connect(this.ctx.destination); } this.level(); },
  level() { if (this.ctx) for (const k of ['sfx', 'music']) this[k].gain.value = G.set.mute ? 0 : G.set[k]; },
  tone(f, len = .12, type = 'triangle', to = f, vol = .25, bus = 'sfx') { if (!this.ctx || G.manual) return; const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(this[bus]); o.start(t); o.stop(t + len); },
  jump() { this.tone(260, .16, 'triangle', 520); }, land() { this.tone(120, .08, 'sine', 70); }, push() { this.tone(90, .2, 'sawtooth', 60, .12); },
  good() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, .2), i * 90)); }, bad() { this.tone(220, .3, 'sawtooth', 90, .15); }, blip() { this.tone(440, .05, 'square', 420, .06); },
};

// ---------- input: k is held down, hit is pressed this frame ----------
const I = window.I = { k: {}, hit: {}, stick: { x: 0, y: 0 }, look: { x: 0, y: 0 }, pointer: null, touch: false, pad: false };
I.MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', KeyE: 'use', Enter: 'use', Space: 'jump', Escape: 'menu', KeyM: 'mute', KeyQ: 'swap', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3' };
addEventListener('keydown', e => { const a = I.MAP[e.code]; if (!a || e.target.matches?.('button, input') && (e.code === 'Enter' || e.code === 'Space' || e.code.startsWith('Arrow'))) return; e.preventDefault(); if (!e.repeat) I.hit[a] = true; I.k[a] = true; S.init(); });
addEventListener('keyup', e => { const a = I.MAP[e.code]; if (a) I.k[a] = false; });
addEventListener('blur', () => { I.k = {}; });
const view = $('#view'), fingers = {};
view.addEventListener('pointerdown', e => {
  S.init(); view.setPointerCapture?.(e.pointerId); if (e.pointerType === 'touch') { I.touch = true; document.body.classList.add('touch'); }
  fingers[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, move: e.pointerType === 'touch' && e.clientX < innerWidth * .45 }; I.pointer = { x: e.clientX, y: e.clientY };
  if (G.mode === 'talk') I.hit.use = true; else if (e.pointerType === 'mouse') { if (e.button === 2) I.hit.swap = true; else { I.k.fire = true; I.hit.fire = true; } }
  if (e.pointerType === 'mouse' && G.lockMouse && G.mode === 'play') try { view.requestPointerLock()?.catch?.(() => { }); } catch { }      // dragging still works if this is refused
});
addEventListener('pointermove', e => {
  const f = fingers[e.pointerId]; if (f || e.pointerType === 'mouse') I.pointer = { x: e.clientX, y: e.clientY };
  if (document.pointerLockElement === view) { I.look.x += e.movementX; I.look.y += e.movementY; return; } if (!f) return;
  if (f.move) { I.stick.x = clamp((e.clientX - f.x0) / 50, -1, 1); I.stick.y = clamp((e.clientY - f.y0) / 50, -1, 1); } else { I.look.x += e.clientX - f.x; I.look.y += e.clientY - f.y; }
  f.x = e.clientX; f.y = e.clientY;
});
view.addEventListener('contextmenu', e => e.preventDefault()); view.addEventListener('wheel', () => { I.hit.swap = true; }, { passive: true });
const lift = e => { if (e.pointerType === 'mouse') I.k.fire = false; if (fingers[e.pointerId]?.move) I.stick.x = I.stick.y = 0; delete fingers[e.pointerId]; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.mode === 'play' && G.lockMouse) UI.pause(); });
document.querySelectorAll('[data-hit]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); S.init(); b.setPointerCapture?.(e.pointerId); I.hit[b.dataset.hit] = I.k[b.dataset.hit] = true; }));
for (const n of ['pointerup', 'pointercancel']) document.querySelectorAll('[data-hit]').forEach(b => b.addEventListener(n, () => { I.k[b.dataset.hit] = false; }));
let padWas = {};
I.axes = () => { // movement as x and y from -1 to 1
  let x = (I.k.right ? 1 : 0) - (I.k.left ? 1 : 0) + I.stick.x, y = (I.k.down ? 1 : 0) - (I.k.up ? 1 : 0) + I.stick.y;
  const p = !G.manual && [...(navigator.getGamepads?.() || [])].find(Boolean), dead = v => Math.abs(v) < .18 ? 0 : v;
  if (p) { x += dead(p.axes[0]); y += dead(p.axes[1]); }
  const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
};
I.poll = dt => { const p = !G.manual && [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return; const dead = v => Math.abs(v) < .18 ? 0 : v; I.look.x += dead(p.axes[2] || 0) * 700 * dt; I.look.y += dead(p.axes[3] || 0) * 500 * dt; for (const [i, a] of [[0, 'use'], [2, 'jump'], [7, 'jump'], [3, 'swap'], [9, 'menu']]) { const on = p.buttons[i]?.pressed; if (on && !padWas[i]) { I.hit[a] = true; I.pad = true; } if (on !== !!padWas[i]) I.k[a] = !!on; padWas[i] = on; } };

// ---------- rooms and the loop ----------
// Each game file supplies G.clearRoom(), G.tick(dt), G.draw() and G.inside(pos).
G.go = name => { G.clearTimers(); UI.hush(); UI.prompt(''); G.clearRoom(); G.room = name; G.save.room = name; G.rooms[name](); G.safe = { ...pos(G.p) }; G.keep(); };
G.begin = (room = Object.keys(G.rooms)[0]) => { G.time = 0; G.mode = 'play'; UI.close(); G.go(room); };
const pos = p => ({ x: p.x, y: p.y, z: p.z || 0 });
G.step = dt => {
  I.poll(dt); if (I.hit.mute) { G.set.mute = !G.set.mute; G.keepSettings(); }
  if (G.mode === 'talk') { if (I.hit.use || I.hit.jump) UI.next(); }
  else if (G.mode === 'play') {
    if (I.hit.menu) UI.pause();
    else {
      G.time += dt; const now = timers.filter(t => (t.t -= dt) <= 0); timers = timers.filter(t => t.t > 0); now.forEach(t => t.fn()); if (G.mode === 'play') G.tick(dt);
      // Safety net. If this ever counts above zero in a test, there is a hole in the room.
      if (G.inside(G.p)) { if (G.p.ground !== false) G.safe = pos(G.p); } else { G.rescues++; Object.assign(G.p, G.safe, { vy: 0 }); }
    }
  } else if (G.mode === 'pause' && I.hit.menu) UI.resume();
  I.hit = {}; I.look.x = I.look.y = 0;
};
let last = 0;
const loop = t => { requestAnimationFrame(loop); if (G.manual) return; const dt = clamp((t - last) / 1000, 0, .05); last = t; G.step(dt); G.draw(dt); };
G.boot = () => { UI.title(); G.ready = true; requestAnimationFrame(loop); };
