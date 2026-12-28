// Art: everything is drawn in code to look inked and coloured with markers, then kept as sprites.
// The rule taken from the picture: heavy wobbly ink lines, flat muted colour, black specks, no lighting.
'use strict';
const INK = '#17100f', ar = G.rng(41), jit = a => (ar() - .5) * 2 * a, pick = a => a[ar() * a.length | 0];
const sheet = (w, h, s, fn) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const x = c.getContext('2d'); x.scale(s, s); x.lineCap = x.lineJoin = 'round'; fn(x); return Object.assign(c, { w, h }); };
const trace = (c, pts, a = 1, open) => { // a smooth line through points, each nudged a little so nothing is ruler-straight
  const p = pts.map(([x, y]) => [x + jit(a), y + jit(a)]), n = p.length; c.beginPath();
  if (open) { c.moveTo(...p[0]); for (let i = 1; i < n; i++) { const [x, y] = p[i - 1], [u, v] = p[i]; c.quadraticCurveTo((x + u) / 2 + jit(a), (y + v) / 2 + jit(a), u, v); } return; }
  const P = new Path2D(); P.moveTo(...p[0]); for (let i = 1; i <= n; i++) { const [x, y] = p[i - 1], [u, v] = p[i % n]; P.quadraticCurveTo((x + u) / 2 + jit(a), (y + v) / 2 + jit(a), u, v); } P.closePath(); return P;
};
const line = (c, pts, w = 2, col = INK, a = .8) => { trace(c, pts, a, true); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const shape = (c, pts, fill, w = 2.6, a = 1, shade = .16) => {
  const P = trace(c, pts, a); c.fillStyle = fill; c.fill(P); c.save(); c.clip(P);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = x1 - x0, H = y1 - y0;
  if (shade) { c.fillStyle = `rgba(20,10,25,${shade})`; c.beginPath(); c.moveTo(x1 - W * .26, y0); c.quadraticCurveTo(x1 - W * .12, y0 + H * .5, x1 - W * .34, y1); c.lineTo(x1 + 4, y1 + 4); c.lineTo(x1 + 4, y0 - 4); c.fill(); }
  for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? 'rgba(255,240,215,.08)' : 'rgba(20,10,10,.06)'; c.lineWidth = 3 + ar() * 6; c.beginPath(); const y = y0 + ar() * H; c.moveTo(x0, y); c.lineTo(x1, y + jit(5)); c.stroke(); }
  c.restore(); if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(P); }
};
const limb = (c, pts, w, col) => { const p = pts.map(([x, y]) => [x + jit(.8), y + jit(.8)]); for (const [lw, k] of [[w + 4.6, INK], [w, col]]) { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = lw; c.strokeStyle = k; c.stroke(); } };
const oval = (x, y, a, b, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * a, y + Math.sin(i / n * TAU) * b]);
const box2 = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const hatch = (c, x, y, w, h, n, col = INK) => { for (let i = 0; i < n; i++) { const a = x + ar() * w, b = y + ar() * h; line(c, [[a, b], [a + 4 + jit(2), b + 5 + jit(2)]], 1.2, col, .4); } };
const splat = (c, x, y, r, col = '#a3201c', n = 9) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = ar() * TAU, d = ar() * r, q = (1 - d / r) * r * .45 + 1.2; c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * .6, q, q * .65, a, 0, TAU); c.fill(); } };

// ---------- people ----------
// pose: walk frames 0 to 3. back: seen from behind. Feet are at 0,0 in a 120 by 150 sprite.
const LOOKS = [
  { skin: '#a9b09a', shirt: '#4d678c', legs: '#4a3a38', hair: '#2a1c1a' }, { skin: '#b9b7a6', shirt: '#7c3440', legs: '#34405c', brain: true },
  { skin: '#9aa391', shirt: '#c9c1b2', legs: '#5a5148', hair: '#7a4a2c', blood: 2 }, { skin: '#a7a89c', shirt: '#6b6a5a', legs: '#2f2a35', hair: '#c4b9a0', long: true },
  { skin: '#8f9c93', shirt: '#6a4a72', legs: '#46454a', bald: true }, { skin: '#b3ab98', shirt: '#8a5a3c', legs: '#33455e', hair: '#1d1a22', long: true, blood: 1 },
  { skin: '#9ca795', shirt: '#5c7a72', legs: '#3c302e', brain: true, blood: 1 }, { skin: '#aba793', shirt: '#dfd8c8', legs: '#2b2b33', hair: '#4b3526', tie: true },
];
const RUNNER = { skin: '#c3a79c', shirt: '#b8332b', legs: '#24242c', hair: '#141014', blood: 2 }, BIG = { skin: '#93a08c', shirt: '#8d97a8', legs: '#57483a', bald: true, wide: 1.5, blood: 2 };
const YOU = { skin: '#d9a07c', shirt: '#e5b32e', legs: '#38507c', hat: '#cf3b30', alive: true };
const person = (L, back, f) => sheet(130, 160, 2, c => {
  c.translate(65, 150); const s = Math.sin(f * Math.PI / 2), w = L.wide || 1, z = !L.alive, t = z ? jit(3) : 0, sh = 17 * w; c.scale(1, 1);
  for (const d of [-1, 1]) { const lift = Math.max(0, s * d) * 9; shape(c, oval(d * 10 * w + 2, -3 - lift, 9 * w, 5), z ? '#3b2d2a' : '#5b3a28', 2.4); limb(c, [[d * 7 * w, -50], [d * 10 * w + d, -27 - lift * .7], [d * 10 * w, -9 - lift]], 11 * w, L.legs); }
  const arms = () => { for (const d of [-1, 1]) { const e = z ? [[d * sh, -88], [d * (sh + 11), -72 + s * d * 2], [d * (sh + 4), -93 + s * d * 4]] : [[d * sh, -88], [d * (sh + 6), -72], [d * (sh + 3), -58 + s * d * 5]]; limb(c, e.slice(0, 2), 9 * w, L.shirt); limb(c, e.slice(1), 7 * w, z ? L.skin : L.shirt); const [hx, hy] = e[2]; shape(c, oval(hx, hy, 5.5 * w, 5 * w, 7), L.skin, 2.2); if (z) for (const q of [-4, 0, 4]) line(c, [[hx + q, hy - 3], [hx + q * 1.5 + d, hy - 11]], 2.6, INK); } };
  if (back && z) arms();
  const hem = z ? [[13, -45], [8, -38], [4, -46], [-1, -37], [-6, -45], [-10, -39], [-14, -46]] : [[15, -42], [0, -40], [-15, -42]];
  shape(c, [[-9 * w, -95], [9 * w, -95], [sh + 3, -88], [15 * w, -66], ...hem.map(([x, y]) => [x * w, y])  , [-15 * w, -66], [-sh - 3, -88]], L.shirt);
  hatch(c, 3 * w, -78, 9 * w, 26, 6); if (!z && !back) { line(c, [[0, -93], [1, -42]], 2); for (const y of [-80, -68, -56]) line(c, [[-4, y], [3, y]], 2.2, '#fff4d0'); }
  if (L.tie && !back) shape(c, [[-3, -92], [3, -92], [5, -66], [0, -60], [-4, -66]], '#8e2f35', 2);
  if (L.blood) { splat(c, jit(6), -72, 13 * L.blood * .8, '#a3201c', 8 * L.blood); }
  if (!(back && z)) arms();
  const hy = -110, hx = t; shape(c, [[hx - 13, hy - 6], [hx - 9, hy - 15], [hx + 9, hy - 15], [hx + 14, hy - 5], [hx + 12, hy + 8], [hx + 5, hy + 17], [hx - 5, hy + 17], [hx - 12, hy + 8]], back && L.hair ? L.hair : L.skin, 2.8);
  if (!back) {
    const e = 3; // looking slightly to the right; the sprite is flipped for left
    if (z) { for (const d of [-1, 1]) { shape(c, oval(hx + e + d * 6, hy - 1, 4.4, 4, 8), '#f1e6cf', 2, .4, 0); c.fillStyle = INK; c.fillRect(hx + e + d * 6 - 1, hy - 1.5, 2, 2); } line(c, [[hx - 4, hy - 7], [hx + 1, hy - 5]], 2); line(c, [[hx + 6, hy - 5], [hx + 12, hy - 7]], 2); shape(c, [[hx - 3, hy + 8], [hx + 9, hy + 7], [hx + 7, hy + 14], [hx - 1, hy + 14]], '#3a1212', 2, .5, 0); for (const q of [0, 3.4, 6.6]) { c.fillStyle = '#e8dcc0'; c.fillRect(hx - 1 + q, hy + 8.5, 2.2, 2.4); } hatch(c, hx - 11, hy + 2, 5, 8, 4); }
    else { for (const d of [-1, 1]) { c.fillStyle = INK; c.beginPath(); c.ellipse(hx + e + d * 5, hy + 1, 1.8, 2.6, 0, 0, TAU); c.fill(); } line(c, [[hx + e, hy + 2], [hx + e + 3, hy + 6]], 1.8); line(c, [[hx, hy + 11], [hx + 7, hy + 10]], 2.2); hatch(c, hx - 9, hy + 8, 18, 6, 9); }
  }
  if (L.brain) { shape(c, [[hx - 13, hy - 7], [hx - 12, hy - 19], [hx - 3, hy - 24], [hx + 8, hy - 22], [hx + 14, hy - 14], [hx + 13, hy - 6], [hx, hy - 10]], '#c9566a', 2.6); for (const q of [-8, -2, 4, 9]) line(c, [[hx + q, hy - 20], [hx + q + 3, hy - 16], [hx + q - 1, hy - 12]], 1.8, '#6d1e30'); }
  else if (L.hat) { shape(c, [[hx - 14, hy - 5], [hx - 13, hy - 17], [hx, hy - 24], [hx + 13, hy - 17], [hx + 14, hy - 5]], L.hat); shape(c, [[hx - 15, hy - 9], [hx + 15, hy - 9], [hx + 15, hy - 3], [hx - 15, hy - 3]], '#a82c25', 2.4); shape(c, oval(hx, hy - 25, 5, 4.5, 8), '#f1e6cf', 2.2); }
  else if (L.hair) { const l = L.long ? 14 : -2; shape(c, [[hx - 15, hy + l], [hx - 15, hy - 12], [hx - 7, hy - 21], [hx + 6, hy - 21], [hx + 15, hy - 12], [hx + 15, hy + (back ? l : -4)], [hx + 9, hy - 9], [hx, hy - 11], [hx - 9, hy - 7]], L.hair); }
  if (L.bald) { line(c, [[hx - 6, hy - 11], [hx + 1, hy - 9]], 1.6); if (!back) splat(c, hx - 7, hy - 10, 5, '#a3201c', 5); }
});
const cast = L => [0, 1].map(b => [0, 1, 2, 3].map(f => person(L, !!b, f)));
const ART = { z: LOOKS.map(cast), run: cast(RUNNER), big: cast(BIG), you: cast(YOU) };

// ---------- fence ----------
const FW = 260, FH = 130;
ART.fence = [0, 1].map(gate => sheet(FW + 20, FH + 20, 2, c => {
  c.translate(10, 14); c.save(); c.beginPath(); c.rect(4, 6, FW - 8, FH - 14); c.clip();
  for (const [w, col] of [[3.4, INK], [1.7, '#c4ccd0']]) { c.strokeStyle = col; c.lineWidth = w; for (let x = -FH; x < FW + FH; x += 19) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + FH, FH); c.moveTo(x + FH, 0); c.lineTo(x, FH); c.stroke(); } } c.restore();
  const pipe = (a, b, w = 7) => { limb(c, [a, b], w, '#a9b4bd'); line(c, [[a[0] - 1.5, a[1] - 1.5], [b[0] - 1.5, b[1] - 1.5]], 1.8, '#eef0ea', .3); };
  pipe([5, 4], [FW - 5, 4]); pipe([5, FH - 8], [FW - 5, FH - 8]); pipe([5, 2], [5, FH]); pipe([FW - 5, 2], [FW - 5, FH]);
  if (gate) { shape(c, box2(FW / 2 - 52, 38, 104, 44), '#e5b32e', 3); c.fillStyle = INK; c.font = '900 27px "Londrina Solid", "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillText('EXIT', FW / 2, 70); }
}));

// ---------- the car: a boxy wagon ----------
const RED = '#b8332b', wheel = (c, x, y, r = 31) => { shape(c, oval(x, y, r, r, 16), '#34302f', 3.4, .8); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; line(c, [[x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8], [x + Math.cos(a) * r * .97, y + Math.sin(a) * r * .97]], 1.8); } shape(c, oval(x, y, r * .56, r * .56, 12), '#b9b6ae', 2.6); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.fillStyle = INK; c.beginPath(); c.arc(x + Math.cos(a) * r * .33, y + Math.sin(a) * r * .33, 2.6, 0, TAU); c.fill(); } shape(c, oval(x, y, 4, 4, 7), '#8a8780', 1.8); };
const body = (c, up) => { // side of the wagon standing on its wheels, ground at y 0
  shape(c, [[-172, -36], [-172, -80], [-150, -86], [-128, -128], [52, -128], [88, -86], [164, -76], [174, -58], [174, -34], [120, -28], [-120, -28]], RED, 3.6, 1.2);
  const glass = up ? '#7f97a5' : '#241c22'; for (const g of [[[-138, -88], [-120, -119], [-72, -119], [-72, -88]], [[-62, -88], [-62, -119], [-10, -119], [-10, -88]], [[0, -88], [0, -119], [46, -119], [72, -88]]]) { shape(c, g, glass, 2.8); line(c, [[g[0][0] + 14, -94], [g[0][0] + 30, -112]], 2, '#e6ded0'); if (!up) line(c, [[g[0][0] + 22, -90], [g[0][0] + 34, -103], [g[0][0] + 28, -117]], 1.6, '#e6ded0'); }
  shape(c, [[-168, -70], [168, -64], [168, -50], [-168, -52]], '#a8713f', 2.4); for (let i = 0; i < 16; i++) { const x = -160 + i * 20; line(c, [[x, -64 + jit(3)], [x + 14, -60 + jit(3)]], 1.2, '#5b3519'); }
  for (const x of [-67, -5, 76]) line(c, [[x, -118], [x, -34]], 2.4); for (const x of [-26, 52]) shape(c, box2(x, -80, 16, 5), '#d8d2c6', 1.8);
  shape(c, box2(166, -72, 9, 13), '#f3d98a', 2.2); shape(c, box2(-175, -76, 8, 18), '#e08a35', 2.2); shape(c, box2(-182, -40, 26, 9), '#b9b6ae', 2.4); shape(c, box2(158, -40, 24, 9), '#b9b6ae', 2.4);
  hatch(c, -160, -48, 320, 12, 26); for (const x of [-112, 112]) { c.fillStyle = INK; c.beginPath(); c.arc(x, -30, 36, Math.PI, TAU); c.fill(); }
};
const carUp = hasWheel => sheet(420, 220, 2, c => { c.translate(200, 196); wheel(c, -92, -44, 27); wheel(c, 130, -44, 27); shape(c, [[-128, -128], [-112, -152], [66, -152], [52, -128]], '#cf4a3d', 3); for (const y of [-148, -140, -133]) line(c, [[-112, y], [48, y]], 2.4, '#5b2320'); shape(c, [[88, -86], [100, -100], [172, -92], [164, -76]], '#cf4a3d', 3); body(c, true); wheel(c, 112, -31); if (hasWheel) wheel(c, -112, -31); else shape(c, oval(-112, -34, 11, 11), '#8a8780', 2.6); });
ART.up = [carUp(false), carUp(true)];
ART.down = sheet(420, 240, 2, c => {
  c.translate(210, 214); wheel(c, 98, -162, 26); wheel(c, -96, -162, 26);
  shape(c, [[-170, -98], [-150, -140], [186, -140], [172, -98]], '#4a4442', 3.4); limb(c, [[-160, -118], [-20, -122], [60, -112], [150, -118]], 8, '#8a8780'); shape(c, box2(-40, -132, 66, 22), '#6f6964', 2.6); limb(c, [[-120, -134], [-120, -104]], 7, '#746c68'); limb(c, [[112, -134], [112, -104]], 7, '#746c68'); hatch(c, -150, -134, 320, 30, 40);
  c.save(); c.translate(0, -128); c.rotate(Math.PI); c.scale(1, .97); body(c, false); c.restore();
  wheel(c, -112, -104); shape(c, oval(112, -100, 12, 12), '#8a8780', 2.8); for (let i = 0; i < 26; i++) shape(c, oval(-150 + ar() * 310, 4 + ar() * 16, 3 + ar() * 5, 2 + ar() * 3, 5), pick(['#dfe4e0', '#b9c6c9']), 1.5, .5, 0);
});

// ---------- things in the lot ----------
const prop = (w, h, fn) => sheet(w, h, 2, c => { c.translate(w / 2, h - 8); fn(c); });
ART.wheel = prop(90, 60, c => { shape(c, oval(0, -17, 36, 19, 16), '#34302f', 3.2); shape(c, oval(0, -25, 35, 17, 16), '#45403e', 3); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; line(c, [[Math.cos(a) * 28, -25 + Math.sin(a) * 13], [Math.cos(a) * 34, -25 + Math.sin(a) * 16]], 1.8); } shape(c, oval(0, -25, 18, 9), '#b9b6ae', 2.6); });
ART.gas = prop(60, 70, c => { shape(c, [[-18, 0], [-18, -34], [-8, -42], [18, -42], [18, 0]], '#cf3b30', 3); limb(c, [[-6, -44], [-6, -50], [12, -50], [12, -44]], 4, '#cf3b30'); limb(c, [[-14, -38], [-24, -54]], 5, '#e5b32e'); line(c, [[-10, -30], [10, -8]], 3, '#7d1f1a'); line(c, [[10, -30], [-10, -8]], 3, '#7d1f1a'); });
ART.jack = prop(80, 50, c => { limb(c, [[-28, -4], [28, -4]], 7, '#3f74a8'); limb(c, [[-24, -6], [0, -24], [24, -6]], 6, '#3f74a8'); shape(c, box2(-9, -32, 18, 7), '#b9b6ae', 2.4); limb(c, [[24, -8], [36, -20]], 4, '#b9b6ae'); });
ART.hub = prop(44, 34, c => { shape(c, oval(0, -9, 17, 10, 12), '#cfd3d0', 3); shape(c, oval(0, -10, 6, 3.5), '#8d9698', 2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; line(c, [[Math.cos(a) * 9, -9 + Math.sin(a) * 5], [Math.cos(a) * 14, -9 + Math.sin(a) * 8]], 2); } });
ART.ammo = prop(44, 36, c => { shape(c, box2(-15, -20, 30, 20), '#8a6a35', 2.8); for (const x of [-9, 0, 9]) shape(c, [[x - 3, -18], [x - 3, -26], [x, -30], [x + 3, -26], [x + 3, -18]], '#e5b32e', 2); });
ART.aid = prop(48, 40, c => { shape(c, box2(-18, -24, 36, 24), '#f1e6cf', 3); shape(c, box2(-3, -20, 6, 16), '#cf3b30', 0); shape(c, box2(-9, -15, 18, 6), '#cf3b30', 0); });
ART.paper = prop(80, 50, c => { for (const [x, y, r] of [[-14, -14, -.3], [12, -18, .4], [2, -8, .1]]) { c.save(); c.translate(x, y); c.rotate(r); shape(c, box2(-15, -10, 30, 20), '#efe7d8', 2.4); for (const q of [-5, 0, 5]) line(c, [[-10, q], [8, q]], 1.4, '#6a6058'); c.restore(); } });
ART.dumpster = prop(230, 150, c => { shape(c, [[-100, -92], [-86, -122], [94, -122], [100, -92]], '#3d5a52', 3.4); shape(c, [[-100, -92], [100, -92], [94, 0], [-94, 0]], '#4f7468', 3.6); for (const x of [-60, -20, 20, 60]) line(c, [[x, -86], [x * .96, -6]], 3); shape(c, box2(-70, -66, 60, 26), '#efe7d8', 2.4); c.fillStyle = INK; c.font = '900 20px "Londrina Solid", sans-serif'; c.textAlign = 'center'; c.fillText('TRASH', -40, -46, 50); hatch(c, 20, -80, 66, 70, 30); shape(c, oval(-30, -124, 34, 14, 9), '#2a2628', 3); shape(c, oval(34, -122, 26, 11, 9), '#5b4d42', 3); });
ART.barrel = prop(80, 100, c => { shape(c, [[-26, -70], [26, -70], [25, -4], [0, 3], [-25, -4]], '#c06a2c', 3.4); for (const y of [-50, -26]) line(c, [[-26, y], [0, y + 5], [26, y]], 3); shape(c, oval(0, -71, 26, 10, 12), '#8d4a1d', 3); hatch(c, 4, -64, 18, 54, 14); });
ART.block = prop(190, 80, c => { shape(c, [[-84, -46], [-78, -58], [82, -58], [84, -46]], '#cfc8ba', 3); shape(c, [[-84, -46], [84, -46], [90, 0], [-90, 0]], '#a59d90', 3.4); hatch(c, -80, -42, 160, 38, 40); for (const x of [-70, -30, 10, 50]) shape(c, [[x, -36], [x + 16, -36], [x + 6, -14], [x - 10, -14]], '#e5b32e', 2.2); });
ART.toilet = prop(130, 200, c => { shape(c, [[-48, -156], [0, -176], [50, -156]], '#dcd5c5', 3.4); shape(c, box2(-46, -156, 94, 156), '#4d678c', 3.6); shape(c, box2(-32, -142, 66, 138), '#5d7ca6', 3); for (const y of [-130, -122, -114]) line(c, [[-18, y], [18, y]], 2.6); shape(c, oval(24, -76, 4, 4), '#efe7d8', 2); hatch(c, 4, -100, 28, 90, 22); });
ART.pole = prop(150, 400, c => { shape(c, box2(-15, -18, 30, 18), '#a59d90', 3); limb(c, [[0, -16], [0, -350], [52, -368]], 8, '#6b6f78'); shape(c, [[34, -378], [70, -374], [66, -360], [32, -362]], '#f3d98a', 3); });

// ---------- ground and city ----------
const drawGround = (W, H, M) => sheet(W + M * 2, H + M * 2, 1, c => {
  c.fillStyle = '#a5a097'; c.fillRect(0, 0, W + M * 2, H + M * 2); for (let i = 0; i < 900; i++) { c.fillStyle = pick(['rgba(120,112,100,.07)', 'rgba(225,215,195,.07)', 'rgba(90,82,84,.05)']); c.beginPath(); c.ellipse(ar() * (W + 2 * M), ar() * (H + 2 * M), 30 + ar() * 120, 12 + ar() * 40, jit(.4), 0, TAU); c.fill(); }
  c.translate(M, M); c.fillStyle = 'rgba(60,56,70,.34)'; for (const r of [[-M, -M, W + 2 * M, M], [-M, H, W + 2 * M, M], [-M, 0, M, H], [W, 0, M, H]]) c.fillRect(...r);
  for (let i = 0; i < 8; i++) { const x = 180 + i * 178; if (i !== 3 && i !== 4) line(c, [[x, H - 250], [x + 6, H - 40]], 9, 'rgba(240,230,205,.55)', 2); }
  for (let i = 0; i < 46; i++) { const x = ar() * W, y = 30 + ar() * (H - 50); if (i % 3) shape(c, box2(x, y, 12 + ar() * 12, 8 + ar() * 8), pick(['#d9d0bf', '#8a6a4a', '#7c3440', '#4d678c']), 1.8, 2, 0); else for (let q = -3; q < 4; q++) line(c, [[x, y], [x + q * 4, y - 12 - ar() * 9]], 2, pick(['#4c5a3c', '#5d6a42', INK])); }
  for (let i = 0; i < 18; i++) { let x = ar() * W, y = ar() * H; const p = [[x, y]]; for (let j = 0; j < 5; j++) p.push([x += jit(46), y += ar() * 26]); line(c, p, 1.8, INK, 3); }
  c.fillStyle = INK; for (let i = 0; i < 1500; i++) { const x = -M + ar() * (W + 2 * M), y = -M + ar() * (H + 2 * M), s = 1.5 + ar() * 3.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 1.7, y + jit(1.5)); c.lineTo(x + s, y + s); c.lineTo(x - s * .4, y + s * .7); c.fill(); }
});
const drawCity = (W, wins) => sheet(W, 620, 1.5, c => {
  c.fillStyle = '#0b0608'; c.fillRect(0, 0, W, 620);
  const tower = (x, w, h, col, step) => { shape(c, box2(x, 620 - h, w, h + 6), col, 3.4, 1.4, .22); shape(c, box2(x - 4, 620 - h - 8, w + 8, 11), col, 3); if (ar() < .5) { const q = x + w * (.25 + ar() * .4); if (ar() < .5) { limb(c, [[q, 612 - h], [q, 578 - h]], 3, col); } else shape(c, box2(q, 590 - h, 26, 24), col, 3); }
    for (let y = 620 - h + 20; y < 600; y += step * 1.35) for (let u = x + 11; u < x + w - step * .7; u += step) { const lit = ar() < .5; shape(c, box2(u, y, step * .62, step * .85), lit ? pick(['#eda33b', '#f3c85a', '#e58a34', '#f1b64a']) : '#1c1720', 1.7, .6, 0); if (lit) { line(c, [[u + 2, y + step * .4], [u + step * .56, y + step * .36]], 1.3, 'rgba(90,40,10,.7)'); wins.push([u, y, step * .62, step * .85]); } } };
  for (let x = -20; x < W; ) { const w = 90 + ar() * 80; tower(x, w, 300 + ar() * 250, pick(['#37507a', '#5a2440', '#2f4668', '#472036']), 21); x += w + ar() * 70; }
  for (let x = -40; x < W; ) { const w = 150 + ar() * 130, h = 100 + ar() * 110; tower(x, w, h, pick(['#4a4d52', '#3f4a4c', '#54474a']), 27); if (ar() < .6) { const u = x + w * .3; for (let y = 620 - h + 32; y < 600; y += 36) { line(c, [[u, y], [u + 56, y]], 3); line(c, [[u + 4, y], [u + 50, y + 34]], 2); for (let q = 0; q < 7; q++) line(c, [[u + q * 9, y - 11], [u + q * 9, y]], 1.4); line(c, [[u, y - 11], [u + 56, y - 11]], 2); } } x += w + 4; }
});

// ---------- later stops ----------
ART.scream = cast({ skin: '#cfd3c4', shirt: '#a7a0b4', legs: '#8d879c', hair: '#ece6d6', long: true, blood: 1 });
ART.boss = cast({ skin: '#8b9a86', shirt: '#2f4668', legs: '#2a3a56', hat: '#e08a35', wide: 1.45, blood: 2 });
ART.pal = cast({ skin: '#c98f6b', shirt: '#3f8f8a', legs: '#4a3a38', hair: '#c4552a', long: true, alive: true });
ART.fuse = prop(60, 50, c => { shape(c, box2(-20, -26, 40, 26), '#6b6f78', 3); for (const x of [-10, 2]) shape(c, box2(x, -20, 8, 15), '#e5b32e', 2); limb(c, [[-14, -28], [-14, -34]], 3, '#c06a2c'); limb(c, [[14, -28], [14, -34]], 3, '#c06a2c'); });
ART.cutters = prop(90, 60, c => { limb(c, [[-34, -6], [6, -22]], 6, '#cf3b30'); limb(c, [[-30, -26], [6, -16]], 6, '#cf3b30'); shape(c, [[4, -26], [32, -28], [36, -20], [32, -10], [4, -12]], '#b9b6ae', 2.8); line(c, [[8, -19], [34, -19]], 2.4); });
ART.battery = prop(70, 60, c => { shape(c, box2(-26, -32, 52, 32), '#2f3440', 3.2); shape(c, box2(-26, -32, 52, 9), '#cf3b30', 2.4); for (const x of [-15, 15]) shape(c, box2(x - 4, -40, 8, 8), '#b9b6ae', 2.2); line(c, [[-18, -12], [-10, -12]], 2.6, '#f1e6cf'); line(c, [[10, -12], [18, -12]], 2.6, '#f1e6cf'); line(c, [[14, -16], [14, -8]], 2.6, '#f1e6cf'); });
ART.tank = prop(70, 90, c => { shape(c, [[-22, -52], [-12, -64], [12, -64], [22, -52], [22, -8], [12, 1], [-12, 1], [-22, -8]], '#e4dfd2', 3.4); shape(c, box2(-8, -76, 16, 12), '#8a8780', 2.6); shape(c, box2(-18, -44, 36, 20), '#cf3b30', 2.4); c.fillStyle = '#f1e6cf'; c.font = '900 14px "Londrina Solid", sans-serif'; c.textAlign = 'center'; c.fillText('BOOM', 0, -29, 32); hatch(c, 6, -20, 12, 14, 8); });
ART.pump = prop(90, 150, c => { shape(c, box2(-38, -12, 76, 14), '#cfc8ba', 3); shape(c, box2(-26, -112, 52, 102), '#cf4a3d', 3.4); shape(c, box2(-19, -102, 38, 26), '#efe7d8', 2.6); for (const y of [-95, -87]) line(c, [[-13, y], [12, y]], 2.2); limb(c, [[26, -80], [38, -60], [34, -30], [26, -40]], 4, '#34302f'); shape(c, oval(0, -122, 20, 13), '#f3c85a', 3); hatch(c, 0, -66, 22, 50, 18); });
ART.kiosk = prop(330, 230, c => { shape(c, [[-150, -150], [-132, -186], [134, -186], [150, -150]], '#5a2440', 3.6); shape(c, box2(-140, -150, 280, 150), '#c9c1b2', 3.8); shape(c, box2(-120, -112, 130, 62), '#241c22', 3); line(c, [[-100, -60], [-60, -104]], 3, '#e6ded0'); shape(c, box2(40, -116, 62, 114), '#4d678c', 3.2); shape(c, box2(-122, -146, 224, 26), '#e5b32e', 2.8); c.fillStyle = INK; c.font = '900 22px "Londrina Solid", sans-serif'; c.textAlign = 'center'; c.fillText('SNAX  BAIT  LOTTO', -10, -126, 200); hatch(c, -130, -40, 260, 36, 40); });
ART.gen = prop(180, 120, c => { for (const x of [-52, 52]) wheel(c, x, -13, 14); shape(c, box2(-74, -76, 148, 62), '#e08a35', 3.6); shape(c, box2(-62, -66, 50, 40), '#4a4442', 2.8); for (let y = -60; y < -30; y += 8) line(c, [[-56, y], [-18, y]], 2.4, '#8a8780'); shape(c, oval(26, -46, 14, 14), '#cf3b30', 2.8); limb(c, [[56, -78], [56, -94], [68, -98]], 6, '#6f6964'); hatch(c, 0, -34, 66, 16, 16); });
ART.booth = prop(260, 230, c => { shape(c, [[-112, -150], [-104, -176], [104, -176], [112, -150]], '#3f4a4c', 3.6); shape(c, box2(-104, -150, 208, 150), '#7c3440', 3.8); for (let y = -132; y < 0; y += 19) for (let x = -104 + (y / 19 & 1) * 14; x < 96; x += 30) line(c, [[x, y], [x + 26, y]], 1.4, '#4d1d28'); shape(c, box2(-78, -128, 64, 36), '#f3c85a', 3); shape(c, box2(18, -116, 62, 114), '#54474a', 3.2); for (const y of [-80, -58]) limb(c, [[14, y], [84, y + 6]], 4, '#a9b4bd'); shape(c, box2(42, -78, 16, 18), '#e5b32e', 2.4); });
ART.speaker = prop(70, 130, c => { limb(c, [[0, 0], [0, -66]], 7, '#6b6f78'); shape(c, box2(-24, -106, 48, 44), '#4f7468', 3.2); shape(c, oval(0, -84, 14, 14), '#2a2628', 2.6); for (const y of [-90, -84, -78]) line(c, [[-9, y], [9, y]], 2, '#cfd3d0'); });
ART.crank = prop(110, 130, c => { shape(c, box2(-36, -70, 72, 70), '#6b6f78', 3.6); shape(c, oval(0, -40, 28, 28, 14), '#cf3b30', 3.2); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; line(c, [[0, -40], [Math.cos(a) * 26, -40 + Math.sin(a) * 26]], 4); } limb(c, [[0, -40], [30, -78], [42, -78]], 6, '#b9b6ae'); });
ART.lever = prop(110, 170, c => { shape(c, box2(-34, -88, 68, 88), '#e5b32e', 3.6); for (const x of [-30, -8, 14]) shape(c, [[x, -88], [x + 12, -88], [x + 2, -74], [x - 4, -74]], INK, 0); limb(c, [[0, -48], [22, -92]], 7, '#b9b6ae'); shape(c, oval(24, -98, 9, 9), '#cf3b30', 2.8); limb(c, [[-20, -88], [-20, -136]], 5, '#6b6f78'); shape(c, oval(-20, -144, 14, 11), '#cf3b30', 3); });
ART.deck = sheet(250, 320, 1.5, c => { shape(c, box2(3, 3, 244, 314), '#6f6964', 4); for (let y = 22; y < 310; y += 24) line(c, [[4, y], [246, y]], 3); for (const x of [12, 238]) limb(c, [[x, 6], [x, 314]], 9, '#a9b4bd'); for (let y = 20; y < 300; y += 62) shape(c, box2(119, y, 11, 34), '#e5b32e', 2); });
ART.screen = sheet(620, 330, 1.5, c => { for (const x of [70, 200, 420, 550]) limb(c, [[x, 230], [x, 325]], 12, '#54474a'); shape(c, box2(6, 6, 608, 234), '#dcd5c5', 5); shape(c, box2(20, 20, 580, 206), '#efe7d8', 2.5, 1, 0); shape(c, oval(420, 118, 74, 74, 18), '#f3c85a', 3); shape(c, [[20, 226], [20, 176], [130, 150], [270, 186], [400, 164], [600, 190], [600, 226]], '#5a2440', 3); for (let i = 0; i < 9; i++) line(c, [[130 + i * 9, 150 + i * 2], [128 + i * 9, 138 + i * 2]], 3); shape(c, [[196, 172], [200, 118], [214, 104], [228, 118], [232, 174]], INK, 0); shape(c, oval(214, 94, 15, 13), INK, 0); shape(c, box2(190, 84, 48, 6), INK, 0); });
ART.road = (() => { const RW = 2000; return sheet(RW, 1300, 1, c => { c.fillStyle = '#7d766f'; c.fillRect(0, 0, RW, 1300); for (let i = 0; i < 300; i++) { c.fillStyle = pick(['rgba(60,54,58,.1)', 'rgba(210,200,180,.07)']); c.beginPath(); c.ellipse(120 + ar() * (RW - 240), ar() * 1300, 30 + ar() * 90, 10 + ar() * 30, 0, 0, TAU); c.fill(); } c.fillStyle = '#a5a097'; c.fillRect(0, 0, RW, 330); c.fillRect(0, 900, RW, 400); for (const y of [330, 900]) { c.fillStyle = '#cfc8ba'; c.fillRect(0, y - 9, RW, 18); c.fillStyle = INK; c.fillRect(0, y - 11, RW, 3); c.fillRect(0, y + 8, RW, 3); } for (let x = 20; x < RW; x += 200) shape(c, box2(x, 608, 104, 12), '#e5b32e', 2.4); for (let x = 60; x < RW; x += 200) for (const y of [470, 756]) line(c, [[x, y], [x + 70, y]], 6, 'rgba(240,230,205,.55)'); c.fillStyle = INK; for (let i = 0; i < 900; i++) c.fillRect(ar() * RW, ar() * 1300, 2 + ar() * 5, 1.5 + ar() * 3); }); })();
