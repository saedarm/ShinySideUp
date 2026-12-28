// One bot plays every stop two ways, at about a person's pace: ten seconds to look around, then a pause before each job. "Careless" only does the jobs and swings at what is near.
// "Careful" also throws hubcaps, picks up medkits, and shoots and sidesteps the boss. Neither one props the fence.
module.exports = async (p, ok, shots) => {
  await p.evaluate(() => {
    window.bot = (room, care, n, stop, keep) => {
      if (!keep) { G.save = { ...fresh(), flags: { runs: n * 7 } }; const i = Object.keys(LEVELS).indexOf(room); if (i > 0) Object.assign(G.save, { gun: true, ammo: 6, perks: ['coat', 'boots', 'reach'].slice(0, i) }); } G.begin(room);
      const luck = G.rng(n * 13), sc = f => f.hp * (room === 'lot' ? 1 : 5) + (room === 'lot' ? 0 : Math.hypot(f.mid.x - G.car.x, f.mid.y - G.car.y)); let side = 0, stuck = 0, lx = 0, ly = 0, jx = 0, jt = 0, threw = -99, think = 10, seenSteps = '';
      const to = (x, y, r = 30) => { const d = Math.hypot(x - G.p.x, y - G.p.y); if (d < r) return true; let ax = (x - G.p.x) / d, ay = (y - G.p.y) / d; if (Math.hypot(G.p.x - lx, G.p.y - ly) < 1.2) stuck++; else stuck = 0; lx = G.p.x; ly = G.p.y; if (stuck > 5 && jt <= 0) { jt = 34; jx = luck() < .5 ? 1 : -1; } if (jt-- > 0) [ax, ay] = Math.abs(ax) > Math.abs(ay) ? [ax * .2, jx] : [jx, ay * .2]; I.stick.x = ax; I.stick.y = ay; return false; };
      for (let i = 0; i < 40 * 600 && G.mode !== 'end' && G.room === room; i++) {
        I.stick.x = I.stick.y = 0; I.k.use = false; if (G.mode === 'talk') { I.hit.use = true; tick(); continue; } if (stop && stop()) return; if (G.drive) { tick(); continue; }
        if (G.road) { const c = G.car, near = G.road.o.filter(o => !o.good && o.x + o.w / 2 > c.x - 190 && o.x < c.x + 760); if (care) { const free = LANES.map((y, l) => ({ y, d: Math.abs(y - c.y), n: near.filter(o => Math.abs(o.y - 20 - y) < 60).length })).sort((a, b) => a.n - b.n || a.d - b.d)[0]; I.stick.y = clamp((free.y - c.y) / 30, -1, 1); I.stick.x = near.some(o => Math.abs(o.y - 8 - c.y) < 60 && o.x - c.x < 480) ? -1 : 0; } tick(); continue; }
        const c = G.car, q = G.p, z = target(135), steps = G.level.steps.filter(s => open(s) && !s.auto), boss = G.zs.find(z => z.kind === 'boss');
        if (care && boss && near(boss, q) < 420 && (boss.wind > 0 || boss.run > 0)) { const a = boss.dir + Math.PI / 2 * (Math.sin(Math.atan2(q.y - boss.y, q.x - boss.x) - boss.dir) >= 0 ? 1 : -1); I.stick.x = Math.cos(a); I.stick.y = Math.sin(a); tick(); continue; }
        const tk = G.solid.find(b => b.fuse > 0 && near(b, q) < 230); if (tk) { const l = near(tk, q); I.stick.x = (q.x - tk.x) / l; I.stick.y = (q.y - tk.y) / l; tick(); continue; }
        if (z && !c.spin && (z.seen = (z.seen || 0) + 1) > 12) { G.hand = care && G.gun && G.ammo && boss ? 'gun' : 'iron'; if (i % 26 === 0) I.hit.jump = true; if (near(z, q) < 60) { I.stick.x = (q.x - z.x) / 60; I.stick.y = (q.y - z.y) / 60; } tick(); continue; }
        const key = Object.keys(G.done).join() + G.carry; if (key !== seenSteps) { seenSteps = key; think += 3; } if (think > 0) { think -= 1 / 40; tick(); continue; } // people stop and look
        if (G.pal?.down) { if (to(G.pal.x, G.pal.y, 50)) { if (G.carry) drop(); I.k.use = true; } tick(); continue; }
        const up = G.crowd.filter(z => z.heat > 0 && z.loud !== 1500 && (room === 'lot' ? at(z.s).side === 0 : near(at(z.s), q) < 700)).length; if (care && G.hubs && !c.spin && G.time - threw > 8 && (up > 7 || G.p.busy && G.time - threw > 20)) { threw = G.time; const held = G.carry; G.carry = null; q.cool = 0; const f = G.fence.filter(f => !f.down && (room === 'lot' ? f.side === 2 : Math.hypot(f.mid.x - q.x, f.mid.y - q.y) < 800)).sort((a, b) => sc(b) - sc(a))[0] || G.fence[12]; G.hand = 'hub'; attack(Math.atan2(f.mid.y - q.y, f.mid.x - q.x), f.mid); G.hand = 'iron'; G.carry = held; }
        const item = n => G.items.find(i => i.n === n), aid = care && (q.hp < 4 && item('aid') || G.gun && G.ammo < 3 && item('ammo')), cap = care && G.hubs < 2 && G.items.filter(i => i.n === 'hub').sort((a, b) => near(a, q) - near(b, q))[0], body = G.bodies.find(b => !b.done && (b.gives === 'keys' || care && (!G.gun || G.ammo < 3)));
        const st = steps.find(s => s.item && G.carry === s.item) || steps.find(s => s.at), dead = G.gen && !G.gen.on;
        if (aid && !G.carry) to(aid.x, aid.y, 10); else if (cap && !G.carry) to(cap.x, cap.y, 10); else if (!G.carry && body) { if (to(body.x, body.y, 30)) I.k.use = true; }
        else if (dead && !G.carry) { const g = G.solid.find(b => b.id === 'gen'); if (boxGap(g, q) < 44 || to(g.x, g.y + 26, 14)) I.k.use = true; }
        else if (st && st.item && !G.carry) { const o = item(st.item); if (o && to(o.x, o.y, 34)) I.hit.use = true; }
        else if (st) { const b = placeOf(st); if (boxGap(b, q) < 44 || to(b.x + (st.at === 'car' ? 80 : 0), b.y + 28, 14)) I.k.use = true; }
        else { const m = G.pal && !G.zs.length ? G.pal : { x: c.x, y: c.y + 70 }; to(m.x - 50, m.y + 20, 40); }
        tick();
      }
      const T0 = G.time, won = G.room !== room, win = won || !!G.drive || G.room === 'bridge' && !!G.done.start; I.stick.x = I.stick.y = 0; I.k = {}; return { win, t: Math.round(won ? G.save.time : G.time), hp: G.p.hp, prog: Object.keys(G.done).join() };
    };
  });
  const many = (room, care, N = 12) => p.evaluate(([room, care, N]) => { const o = []; for (let n = 1; n <= N; n++) o.push(bot(room, care, n)); return { wins: o.filter(x => x.win).length, t: o.map(x => x.t + (x.win ? 'w' : '')).join(' ') }; }, [room, care, N]);
  const N = 20, lot = [await many('lot', false, N), await many('lot', true, N)]; ok('lot: ignoring the crowd usually loses', lot[0].wins <= 8, lot[0]); ok('lot: hubcaps usually win', lot[1].wins >= 14, lot[1]);
  for (const room of ['road1', 'road2', 'road3']) { const a = await many(room, false), b = await many(room, true); ok(`${room}: not steering loses`, a.wins <= 4, a); ok(`${room}: steering wins`, b.wins >= 10, b); }
  for (const room of ['pumps', 'drivein', 'bridge']) { const a = await many(room, false), b = await many(room, true); ok(`${room}: can be finished`, a.wins + b.wins >= 12, { careless: a, careful: b }); }
  // The whole night in one go, through real menus and saves. A lost stop is retried, as a player would.
  const run = await p.evaluate(() => { G.save = { ...fresh(), flags: { runs: 4 } }; let room = 'lot', tries = 0, log = []; while (tries++ < 40) { bot(room, true, tries, null, true); if (document.querySelector('#menu h1')?.textContent === 'Shiny side up' && !G.save.room) return { done: true, tries, perks: G.save.perks, log }; if (G.save.owe) { document.querySelector('[data-do=perk]').click(); } if (G.save.room !== room) log.push(room + ':' + tries); room = G.save.room; } return { done: false, room, log }; });
  ok('whole night, start to ending', run.done && run.perks.length === 3, run); await p.evaluate(() => G.draw()); await p.screenshot({ path: `${shots}/s_end.png` });
  const snap = async (name, room, stop) => { await p.evaluate(([room, s]) => { bot(room, true, 3, eval(s)); for (let i = 0; i < 60; i++) G.draw(); }, [room, stop]); await p.screenshot({ path: `${shots}/${name}.png` }); };
  await snap('s_road', 'road2', '() => G.car.x > 3600'); await snap('s_pumps', 'pumps', '() => G.prog.fill > .3'); await snap('s_drivein', 'drivein', '() => G.prog.wire > .4'); await snap('s_boss', 'bridge', '() => G.boss && (G.boss.wind > .3 && G.boss.wind < .6)'); await snap('s_bridge', 'bridge', '() => G.car.x > 1330');
  await p.evaluate(() => { G.save = { ...fresh(), gun: true, owe: true }; G.begin('pumps'); G.draw(); }); await p.screenshot({ path: `${shots}/s_pick.png` });
  await p.evaluate(() => { G.save.owe = false; G.begin('pumps'); talk(); tick(30); G.p.x = 300; G.p.y = 860; const t = G.solid.find(b => b.n === 'tank' && b.x === 560); for (let i = 0; i < 6; i++) G.zs.push({ x: 480 + i * 30, y: 850 + i * 14, look: i, kind: i === 2 ? 'scream' : '', hp: 2, v: 60, t: i, stun: 1, kx: 0, ky: 0, wind: 0, face: -1 }); t.fuse = .05; tick(7); camX = 420; G.draw(); }); await p.screenshot({ path: `${shots}/s_boom.png` });
};
