// Levels: the stops, what is in them, and what has to be done. Steps run in any order their `after` allows.
// at: 'car' or the id of something in `solid`. item: what you must be carrying. auto: it happens by itself.
'use strict';
const T = (n, x, y, w, h, id) => ({ n, x, y, w, h, id });
const LEVELS = {
  lot: { name: 'The lot', next: 'road1', car: { x: 800, y: 340, flipped: true }, start: { x: 800, y: 450 }, crowd: 34, max: 56, trickle: 2.2,
    solid: [T('dumpster', 340, 560, 196, 46), T('toilet', 110, 190, 96, 40), T('barrel', 1490, 130, 54, 26), T('barrel', 1540, 175, 54, 26), T('block', 1150, 820, 180, 30), T('block', 520, 800, 180, 30), T('pole', 420, 330, 34, 22), T('pole', 1230, 700, 34, 22)],
    items: [['jack', 205, 235], ['wheel', 1390, 850], ['gas', 1400, 190], ['paper', 700, 610, 0], ['paper', 250, 300, 1], ['aid', 1510, 930], ['aid', 80, 930], ['ammo', 80, 560], ['ammo', 760, 940]],
    bodies: [[260, 760, 5, 'keys'], [1130, 560, 7, 'gun']],
    steps: [
      { id: 'flip', t: 'Flip the car with the jack', at: 'car', item: 'jack', label: 'Hold to jack it over', len: 7, loud: 620, say: 'GRRNK', fin: () => { G.car.spin = .001; } },
      { id: 'wheel', t: 'Bolt on the loose wheel', at: 'car', item: 'wheel', after: ['flip'], label: 'Hold to bolt the wheel on', len: 4, loud: 560, say: 'RATCH' },
      { id: 'gas', t: 'Fill the tank', at: 'car', item: 'gas', after: ['flip'], label: 'Hold to fill the tank', len: 4, loud: 300, say: 'GLUG' },
      { id: 'keys', t: 'Find the keys', body: true },
      { id: 'start', t: 'Start it and get out', at: 'car', after: ['wheel', 'gas', 'keys'], label: 'Hold to start it', len: 6, loud: 1300, say: 'RRR-RRR', fin: () => go() }],
  },
  pumps: { name: 'The pumps', next: 'road2', car: { x: 800, y: 420 }, start: { x: 800, y: 500 }, crowd: 38, max: 66, scream: .1, trickle: 2.6, wear: 10,
    talk: [['Car radio', 'Still here. Still Mags. Still on the roof of the drive-in.'], ['Car radio', 'Tell me you stopped for gas. Tell me you didn’t just drive past the gas.']],
    solid: [T('kiosk', 300, 330, 280, 60), T('pump', 690, 320, 70, 24), T('pump', 910, 320, 70, 24), T('gen', 1330, 800, 150, 40, 'gen'), T('tank', 1180, 160, 44, 24), T('tank', 560, 900, 44, 24), T('tank', 90, 620, 44, 24), T('tank', 1480, 620, 44, 24), T('barrel', 1530, 110, 54, 26), T('dumpster', 760, 860, 196, 46), T('pole', 520, 600, 34, 22)],
    items: [['fuse', 180, 880], ['paper', 640, 600, 2], ['aid', 1520, 920], ['aid', 80, 160], ['ammo', 1240, 120], ['ammo', 380, 560]], bodies: [[1080, 640, 2, 'gun']],
    paint: g => { for (const y of [470, 230]) line(g, [[600, y], [1000, y]], 9, 'rgba(240,230,205,.5)', 2); splat(g, 700, 430, 60, '#3b3230', 10); splat(g, 940, 460, 40, '#3b3230', 9); line(g, [[1290, 780], [1180, 700], [1010, 560], [920, 330]], 6, INK, 6); },
    steps: [
      { id: 'power', t: 'Put a fuse in the generator', at: 'gen', item: 'fuse', label: 'Hold to fit the fuse', len: 4, loud: 420, say: 'KLIK', fin: () => { G.gen = { on: true, hp: 1, t: 0 }; } },
      { id: 'fill', t: 'Fill up while the power holds', at: 'car', after: ['power'], when: () => G.gen?.on, no: 'The generator is out', label: 'Hold to pump gas', len: 19, loud: 380, say: 'GLUG' },
      { id: 'start', t: 'Start it and get out', at: 'car', after: ['fill'], label: 'Hold to start it', len: 5, loud: 1100, say: 'RRR-RRR', fin: () => go() }],
  },
  drivein: { name: 'The drive-in', next: 'road3', car: { x: 1050, y: 420 }, start: { x: 1050, y: 510 }, crowd: 40, max: 66, scream: .1, trickle: 2, wear: 40,
    talk: [['Mags', 'I SEE YOU! Lovely wagon! I’m locked in the booth. Long story. I did it myself.'], ['Mags', 'Cut the chain and I’ll fix your battery. You have a dead battery. I can hear it from here.'], ['Mags', 'The speaker posts still work. They LOVE the speaker posts.']],
    solid: [T('booth', 360, 440, 208, 60, 'booth'), T('speaker', 200, 740, 30, 18), T('speaker', 760, 790, 30, 18), T('speaker', 1340, 720, 30, 18), T('speaker', 700, 200, 30, 18), T('tank', 1430, 150, 44, 24), T('tank', 480, 900, 44, 24), T('tank', 80, 330, 44, 24), T('block', 1040, 700, 180, 30), T('dumpster', 1000, 930, 196, 46)],
    items: [['cutters', 1450, 880], ['battery', 130, 900], ['paper', 900, 620, 3], ['aid', 1530, 560], ['aid', 560, 120], ['ammo', 100, 130], ['ammo', 1230, 900]], bodies: [[620, 620, 0, 'gun'], [1260, 560, 3, 'ammo']],
    paint: g => { for (let i = 0; i < 6; i++) line(g, [[260 + i * 200, 560], [300 + i * 200, 680]], 8, 'rgba(240,230,205,.45)', 2); },
    steps: [
      { id: 'cut', t: 'Cut Mags out of the booth', at: 'booth', item: 'cutters', label: 'Hold to cut the chain', len: 5, loud: 520, say: 'SNIP', fin: () => { G.pal = { x: 400, y: 475, hp: 5, down: false, walk: 0, face: 1, t: 0, safe: 0 }; word(400, 330, 'FINALLY', 46, '#e5b32e'); } },
      { id: 'battery', t: 'Carry the battery to the car', at: 'car', item: 'battery', label: 'Hold to drop the battery in', len: 3, loud: 420, say: 'CLUNK' },
      { id: 'wire', t: 'Protect Mags while she wires it', after: ['cut', 'battery'], auto: true, len: 32 },
      { id: 'start', t: 'Get in, both of you', at: 'car', after: ['wire'], when: () => !G.pal.down && near(G.pal, G.car) < 260, no: 'Not without Mags', label: 'Hold to start it', len: 4, loud: 1100, say: 'RRR-RRR', fin: () => go() }],
  },
  bridge: { name: 'The bridge', next: 'end', car: { x: 880, y: 410 }, start: { x: 880, y: 500 }, crowd: 38, max: 60, scream: .08, trickle: 2.2, wear: 35,
    talk: [['Mags', 'Bridge is up. Of course it’s up. Two cranks, then the big lever.'], ['Mags', 'The lever sets off a siren. The siren goes for forty-five seconds. I’ll keep the engine warm and scream.']],
    solid: [T('crank', 160, 260, 76, 30, 'north'), T('crank', 250, 880, 76, 30, 'south'), T('lever', 1390, 700, 72, 28, 'lever'), T('tank', 640, 740, 44, 24), T('tank', 1120, 800, 44, 24), T('tank', 420, 500, 44, 24), T('tank', 1180, 160, 44, 24), T('block', 640, 240, 180, 30), T('barrel', 1500, 900, 54, 26), T('block', 820, 900, 180, 30)],
    items: [['paper', 760, 600, 4], ['aid', 1530, 120], ['aid', 80, 600], ['aid', 960, 940], ['ammo', 420, 130], ['ammo', 1260, 930], ['ammo', 1000, 180]], bodies: [[560, 620, 4, 'gun']],
    paint: g => { g.fillStyle = '#2f4668'; g.fillRect(W + 105, -M, 200, H + 2 * M); for (let i = 0; i < 90; i++) { const x = W + 112 + ar() * 170, y = -M + ar() * (H + 2 * M); line(g, [[x, y], [x + 14, y - 4], [x + 28, y]], 2.2, pick(['#6f8fb8', INK]), 1); } line(g, Array.from({ length: 30 }, (_, i) => [W + 105, -M + i * 55]), 6, INK, 3); },
    steps: [
      { id: 'n', t: 'Wind the north crank', at: 'north', label: 'Hold to wind the crank', len: 8, loud: 600, say: 'KRANK' },
      { id: 's', t: 'Wind the south crank', at: 'south', label: 'Hold to wind the crank', len: 8, loud: 600, say: 'KRANK' },
      { id: 'pull', t: 'Pull the big lever', at: 'lever', after: ['n', 's'], label: 'Hold to pull it', len: 1.5, loud: 700, say: 'KA-CHUNK' },
      { id: 'lower', t: 'Last until the bridge is down', after: ['pull'], auto: true, len: 45 },
      { id: 'start', t: 'Get in the car', at: 'car', after: ['lower'], label: 'Hold to get in', len: 1.2, loud: 0, fin: () => go() }],
  },
};
const NOTES = [
  'Rules of the lot. 1: They can’t see far. They can HEAR. 2: They push where the noise was. 3: A bent fence can be propped back up. Hold it and swear.',
  'Throw a hubcap at the far side before you do anything loud. They’ll all go look at it. Every time. They are not getting smarter.',
  'Propane: hit it with something, then be somewhere else. It takes out whatever’s nearby, fence included. The pale one with the white hair screams. Get her first.',
  'Hold E at a speaker post and it plays for twelve seconds. Needs a rest after. Now showing: the same movie, every night, since March.',
  'To whoever gets this far: a big fella in a tow cap comes when the siren goes. He runs in straight lines. Stand in front of something hard.'];
const ROADS = {
  road1: { next: 'pumps', rows: 13, two: .15, walkers: 24, talk: [['Car radio', 'Hello? If anyone has a car: my name’s Mags, I’m at the drive-in, and I have forty pounds of popcorn.'], ['Car radio', 'No butter. I’m not going to lie to you.']] },
  road2: { next: 'drivein', rows: 16, two: .4, walkers: 34, talk: [['Car radio', 'You got GAS? I’m in love. Take the overpass. Mind the bit where everyone else crashed.']] },
  road3: { next: 'bridge', rows: 19, two: .6, walkers: 46, talk: [['Mags', 'Turn left. Your other left. It’s fine, there’s only one road.'], ['Mags', 'There’s a lift bridge out of town. After that it’s just trees. I’ve never been so excited about trees.']] },
};
// ---------- one of three after every stop ----------
const PERKS = {
  reach: ['Longer iron', 'You swing further out.'], sweep: ['Follow through', 'One swing can hit four of them.'], quiet: ['Rags on everything', 'Working on things carries a third less far.'],
  quick: ['Steady hands', 'Every hold job is a third faster.'], boots: ['Good boots', 'You move faster.'], hubs: ['Bag of hubcaps', 'Two more hubcaps at every stop.'],
  coat: ['Thicker coat', 'One more hit before you go down.'], ties: ['Zip ties', 'You fix fences twice as fast.'], pockets: ['Deep pockets', 'Eight more rounds at every stop.'],
};
const has = k => G.save.perks.includes(k);
const pickPerk = room => {
  const r = G.rng(room.length * 17 + G.save.flags.runs * 5), left = Object.keys(PERKS).filter(k => !has(k) && (k !== 'pockets' || G.save.gun)), c = []; while (c.length < 3 && left.length) c.push(left.splice(r() * left.length | 0, 1)[0]); G.offer = c;
  G.mode = 'end'; UI.goal(''); UI.info(''); UI.menu(`<h2>In the glovebox</h2><p>Take one. It’s yours for the rest of the night.</p><div class="cards">${c.map(k => `<button class="quiet card" data-do="perk" data-k="${k}"><b>${PERKS[k][0]}</b>${PERKS[k][1]}</button>`).join('')}</div>`);
};
G.takePerk = k => { G.save.perks.push(k); G.save.owe = false; G.begin(G.save.room); };
