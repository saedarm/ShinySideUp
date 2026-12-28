// Plays the game without waiting for real time. Run: npm install && npx playwright install chromium && npm test
// Screenshots go in SHOTS (default: the system temp folder).
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), root = path.join(__dirname, '..'), shots = process.env.SHOTS || os.tmpdir();
const { chromium } = require('playwright');
const page0 = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), needs3 = page0.includes('three.min.js');
const three = needs3 && fs.readFileSync(process.env.THREE_JS || path.join(path.dirname(require.resolve('three')), 'three.min.js'));
const type = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u === '/' ? 'index.html' : u); if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': type[path.extname(f)] || 'text/plain' }).end(fs.readFileSync(f)); }).listen(0);
let bad = 0; const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', name, JSON.stringify(info)); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async size => {
    const p = await b.newPage(size); p.on('pageerror', e => ok('page error', false, e.stack.slice(0, 400)));
    if (needs3) await p.route(/three\.min\.js/, r => r.fulfill({ contentType: 'text/javascript', body: three }));
    await p.goto('http://localhost:' + srv.address().port); await p.waitForFunction(() => window.G && G.ready);
    await p.evaluate(() => { G.manual = true; window.tick = (n = 1, dt = 1 / 40) => { while (n--) G.step(dt); }; window.talk = () => { for (let i = 0; i < 60 && G.mode === 'talk'; i++) { I.hit.use = true; tick(); } }; });
    return p;
  };
  const p = await open({ viewport: { width: 1280, height: 720 } });
  await p.evaluate(() => G.draw(0)); await p.screenshot({ path: path.join(shots, 'title.png') });

  // 1. Mash random buttons in every room for five game minutes. Any rescue means a hole in the room.
  for (const room of process.env.QUICK ? [] : await p.evaluate(() => Object.keys(G.rooms))) {
    const m = await p.evaluate(room => {
      const r = G.rng(room.length * 77); G.begin(room); G.rescues = 0; const where = [];
      for (let i = 0; i < 12000; i++) {
        if (G.mode === 'end' || G.room !== room) G.begin(room);
        if (i % 25 === 0) for (const k of ['up', 'down', 'left', 'right', 'run']) I.k[k] = r() < .4;
        if (r() < .04) I.hit.use = true; if (r() < .04) I.hit.jump = true; if (r() < .1) I.look.x = (r() - .5) * 400;
        const was = G.rescues, at = [G.p.x, G.p.y, G.p.z].map(v => +(v || 0).toFixed(1)); tick(); if (G.rescues > was && where.length < 3) where.push(at);
      }
      I.k = {}; return { rescues: G.rescues, where };
    }, room);
    ok('mash ' + room, m.rescues === 0, m);
    await p.evaluate(room => { G.begin(room); talk(); tick(20); G.draw(0); }, room); await p.screenshot({ path: path.join(shots, room + '.png') });
  }

  // 2. An older save with missing fields still loads.
  ok('old save', await p.evaluate(() => { store.set('-save', { v: 1, room: Object.keys(G.rooms).at(-1) }); const s = G.load(); return !!s && !!s.flags; }));

  // 3. This game's own checks: can it be finished, is it fair.
  await require('./game.js')(p, ok, shots);

  // 4. Phone size.
  const q = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }); await q.evaluate(() => { document.body.classList.add('touch'); I.touch = true; G.begin(); talk(); tick(20); G.draw(0); }); await q.screenshot({ path: path.join(shots, 'phone.png') });
  console.log(bad ? bad + ' failed' : 'all passed', '- now look at the screenshots in', shots);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
