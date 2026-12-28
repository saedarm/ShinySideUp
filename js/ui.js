// UI: goal line, prompts, dialogue and menus.
'use strict';
const show = (id, html) => { const e = $(id); e.hidden = !html; if (e._h !== html) e.innerHTML = e._h = html; };
const UI = {
  lines: [], done: null,
  goal(t) { show('#goal', t); }, info(t) { show('#info', t); },
  prompt(t, key = 'E') { show('#prompt', t && `<b>${I.touch ? $('[data-hit=use]').textContent : I.pad ? 'A' : key}</b>${t}`); },
  // say([['Name', 'Line'], ...], then)
  say(lines, done) { this.lines = lines.slice(); this.done = done; G.mode = 'talk'; this.prompt(''); this.line(); },
  line() { const [who, text] = this.lines[0]; show('#talk', `${who ? `<b>${who}</b>` : ''}${text}<br><small>${I.touch ? 'Tap' : 'E or click'} to go on</small>`); S.blip(); },
  next() { this.lines.shift(); if (this.lines.length) return this.line(); const f = this.done; this.hush(); f?.(); },
  hush() { this.lines = []; this.done = null; show('#talk', ''); if (G.mode === 'talk') G.mode = 'play'; },
  menu(html) { $('#menu').hidden = false; $('#menu').innerHTML = html; $('#pads').hidden = true; if (!G.manual) $('#menu button')?.focus(); },
  close() { $('#menu').hidden = true; $('#pads').hidden = false; view.focus(); },
  sliders: () => ['sfx:Effects', 'music:Music'].concat(G.lockMouse ? 'look:Look' : []).map(s => { const [k, n] = s.split(':'); return `<label><span>${n}</span><input type="range" min="${k === 'look' ? .3 : 0}" max="${k === 'look' ? 2 : 1}" step=".05" value="${G.set[k]}" data-set="${k}"></label>`; }).join(''),
  title() { G.mode = 'title'; const s = G.load(); this.goal(''); this.info(''); this.menu(`<h1>${document.title}</h1><p>${G.blurb || ''}</p>${s?.room && G.rooms[s.room] && s.room !== Object.keys(G.rooms)[0] ? '<button data-do="continue">Continue</button><button class="quiet" data-do="new">New game</button>' : '<button data-do="new">Play</button>'}`); },
  pause() { G.mode = 'pause'; I.k = {}; document.exitPointerLock?.(); this.menu(`<h1>Paused</h1>${this.sliders()}<button data-do="resume">Back to it</button><button class="quiet" data-do="restart">Restart this stop</button><button class="quiet" data-do="title">Quit to title</button>`); },
  resume() { G.mode = 'play'; this.close(); },
  dead(title, text) { G.mode = 'end'; G.keep(); document.exitPointerLock?.(); this.menu(`<h1>${title}</h1><p>${text}</p><button data-do="retry">Try this stop again</button><button class="quiet" data-do="title">Title</button>`); },
  end(title, text) { G.mode = 'end'; G.save.room = ''; G.keep(); document.exitPointerLock?.(); this.menu(`<h1>${title}</h1><p>${text}</p><button data-do="new">Play again</button><button class="quiet" data-do="title">Title</button>`); },
};
$('#talk').addEventListener('click', () => { if (G.mode === 'talk') I.hit.use = true; });
$('#menu').addEventListener('input', e => { const k = e.target.dataset.set; if (k) { G.set[k] = +e.target.value; G.keepSettings(); } });
$('#menu').addEventListener('click', e => { const t = e.target.closest('[data-do]'), d = t?.dataset.do; if (!d) return; S.init(); ({ new: () => { G.save = { ...fresh(), best: G.save.best }; G.begin(); }, continue: () => { G.save = G.load(); G.begin(G.save.room); }, resume: () => UI.resume(), retry: () => G.begin(G.save.room), perk: () => G.takePerk(t.dataset.k), restart: () => { UI.resume(); G.go(G.room); }, title: () => UI.title() })[d](); });
