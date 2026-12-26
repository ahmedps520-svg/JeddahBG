'use strict';
/* The tracker.  On the PC live/live.py rewrites live.js every few seconds; it calls LIVE({...}) and is loaded as a script, so the page also works when it is opened straight from the disk.
   Online the same numbers come from the branch "live" of the repository, where live/publish.py puts them about once a minute; live.js is then only the state of the last update of the page.
   The first address is fresh but answers only 60 times an hour per visitor, the second may be five minutes behind. */
const ONLINE = /(mamar\.site|github\.io)$/.test(location.hostname), NUMBERS = ['https://api.github.com/repos/ahmedps520-svg/JeddahBG/contents/live.json?ref=live', 'https://raw.githubusercontent.com/ahmedps520-svg/JeddahBG/live/live.json'];
const $ = q => document.querySelector(q), num = (v, d = 0) => v.toLocaleString('en', {minimumFractionDigits: d, maximumFractionDigits: d}), two = v => String(v).padStart(2, '0');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const when = t => new Date(t * 1000), hm = t => two(when(t).getHours()) + ':' + two(when(t).getMinutes()), day = t => when(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'long'});
const lasting = s => s < 90 ? 'just started' : s < 5400 ? `${Math.round(s / 60)} min` : `${num(s / 3600, 1)} h`;
let L = null, lines = 8, hover = null;

function LIVE(d) {
  const first = !L; L = d; document.title = `${num(d.built, 2)} % of Jeddah 1:1`; $('#pc').textContent = num(d.built, 2) + ' %';
  $('#drivable').textContent = `${num(d.drive_km)} of ${num(d.km)} km of streets can be driven today.`;
  jobs(); log(); feed(); steps(first); strip.dirty = true;
}

/* ---------- right now ---------- */
function jobs() {
  const ul = $('#jobs'), old = new Map([...ul.children].map(li => [li.dataset.id, li]));
  ul.replaceChildren(...(L.jobs.length ? L.jobs.map(j => {
    const li = old.get(j.id) || el('li', {innerHTML: '<p><strong></strong><span></span></p><div class="bar"><i></i></div><small></small>'}); li.dataset.id = j.id; const part = j.total ? Math.min(1, (j.done || 0) / j.total) : null;
    li.querySelector('strong').textContent = j.title; li.querySelector('span').textContent = part === null ? '' : `${num(j.done || 0)} of ${num(j.total)}${j.unit ? ' ' + j.unit : ''}`;
    li.className = part === null ? 'open' : ''; li.querySelector('i').style.width = part === null ? '' : part * 100 + '%'; li.querySelector('small').textContent = [j.note, lasting(L.now - j.started)].filter(Boolean).join(', '); return li;
  }) : [el('li', {className: 'none', textContent: 'Nothing is running at the moment.'})]));
}
function log() {
  const ol = $('#log'), known = new Set([...ol.children].map(li => li.dataset.k)), had = known.size > 0; let last = null;
  ol.replaceChildren(...L.log.slice(0, lines).map(e => {
    const k = e.t + e.x, d = day(e.t), li = el('li', {}, el('time', {dateTime: when(e.t).toISOString(), textContent: hm(e.t)}), el('span', {textContent: e.x}), e.img ? el('a', {href: e.img}, el('img', {src: e.img, alt: '', loading: 'lazy'})) : null); li.dataset.k = k; if (last && d !== last) li.dataset.day = d; last = d; if (had && !known.has(k) && lines < 9) li.className = 'fresh'; return li;
  })); $('#more').hidden = lines >= L.log.length;
}
$('#more').onclick = () => { lines += 24; log(); };
setInterval(() => { if (!L) return; const old = Date.now() / 1000 - L.now, on = old < (ONLINE ? 900 : 45), c = $('#clock'); c.textContent = !on ? `paused since ${old > 72000 ? day(L.now) + ', ' : ''}${hm(L.now)}` : ONLINE ? `updated ${hm(L.now)}` : new Date().toLocaleTimeString('en-GB'); c.className = on ? '' : 'off'; }, 1000);

/* ---------- posts ---------- */
function feed() {
  const box = $('#feed'), key = L.posts.map(p => p.t).join(); if (box.dataset.key === key) return; box.dataset.key = key;
  const top = L.posts[0], link = $('#newest'); if (top) { link.hidden = false; link.replaceChildren(...(top.img ? [el('img', {src: top.img[0], alt: ''})] : []), el('span', {textContent: `Newest post, ${day(top.t)} ${hm(top.t)}`}), el('b', {textContent: top.title})); }
  box.replaceChildren(...L.posts.map((p, i) => el('article', {className: 'post' + (p.img ? '' : ' plain')},
    p.img ? el('figure', {className: 'n' + Math.min(3, p.img.length)}, ...p.img.map(f => el('a', {href: f}, el('img', {src: f, alt: `Picture for “${p.title}”`, loading: i ? 'lazy' : 'eager'})))) : null,
    el('div', {}, el('time', {dateTime: when(p.t).toISOString(), textContent: `${day(p.t)}, ${hm(p.t)}`}), el('h3', {textContent: p.title}), ...p.text.split('\n').map(t => el('p', {textContent: t}))))));
}

/* ---------- what is left ---------- */
const now = () => L.steps.find(s => s.pc < 99.99);
const state = s => s.pc >= 99.99 ? 'In the game' : s.stages[5].part > 0 ? `${num(s.stages[5].part * 100)} % in the game` : s.stages.slice(1).some(g => g.part > 0) ? 'In progress' : s.pc > 0 ? 'Map data started' : 'Waiting';
function steps(first) {
  const days = (L.now - L.begin) / 86400, pace = L.built / 100 * L.km / days, rest = (1 - L.built / 100) * L.km / pace;
  $('#sums').replaceChildren(...[['Streets', `${num(L.km - L.drive_km)} km`], ['Buildings', num(L.houses - L.houses_done)], ['Area', `${num(L.km2_left)} km²`], ['Pace so far', `${num(pace)} km of street a day`], ['At that pace', `about ${num(rest)} more days without a break`]].map(([a, b]) => el('div', {}, el('dt', {textContent: a}), el('dd', {textContent: b}))));
  const ol = $('#steps'), open = new Set([...ol.querySelectorAll('details[open]')].map(d => d.id));
  ol.replaceChildren(...L.steps.map(s => {
    const li = el('li', {className: s.pc >= 99.99 ? 'done' : s === now() ? 'now' : ''}), d = el('details', {id: 'step' + s.n}); d.open = first ? s === now() : open.has(d.id);
    d.append(el('summary', {}, el('span', {className: 'no', textContent: s.n}), el('span', {className: 'name'}, s.en, ' ', el('span', {lang: 'ar', dir: 'rtl', textContent: s.ar})), el('span', {className: 'say', textContent: state(s)}), el('span', {className: 'pc', textContent: num(s.pc, s.pc % 1 ? 1 : 0) + ' %'}), el('span', {className: 'bar', innerHTML: `<i style="width:${s.pc}%"></i>`})),
      el('div', {className: 'in'}, el('p', {textContent: `${num(s.km2)} km², ${num(s.houses)} buildings, ${num(s.km)} km of streets.${s.parts_en?.length > 1 ? ' ' + s.parts_en.join(', ').replaceAll('Al-', 'Al ') + '.' : ''}`}), el('ul', {}, ...s.stages.map(g => el('li', {}, el('span', {textContent: g.name}), el('span', {className: 'bar', innerHTML: `<i style="width:${g.part * 100}%"></i>`}), el('b', {textContent: g.total ? `${num(g.done)} of ${num(g.total)}` : num(g.part * 100) + ' %'}))))));
    li.append(d); return li;
  }));
}

/* ---------- the city is the progress bar ---------- */
const strip = new Stage($('.board'), (_, st) => {
  if (st.w > 820) return {x: W / 2, y: 0, s: st.w / W, ax: .5, ay: 0};
  const q = STEPS[(L ? now()?.n ?? 1 : 1) - 1].at; return {x: q[0], y: 4300, s: st.w / 8600, ax: .5, ay: .82};
}, st => {
  if (!L) return; const c = now();
  st.inPicture((g, u) => { g.lineJoin = 'round'; if (c) { g.lineWidth = 3 * u; g.strokeStyle = RED; g.stroke(STEPS[c.n - 1].path); } g.lineWidth = 2 * u; g.strokeStyle = '#fff'; g.stroke(BUILT);
    if (hover && hover !== c) { g.lineWidth = 3 * u; g.strokeStyle = '#14181a'; g.stroke(STEPS[hover.n - 1].path); } });
  const tag = s => st.sign({top: STEPS[s.n - 1].at, en: `${s.en} ${num(s.pc)} %`, ar: s.ar}, 1, 46);
  if (hover) tag(hover); else { if (st.w > 820) { st.sign(PLACES.cyan, 1, 40); st.sign(PLACES.sharif, 1, 40); } if (c) tag(c); }
}, true);
const pick = e => { const r = strip.canvas.getBoundingClientRect(), c = strip.cam; if (!L || !c) return null; const x = (e.clientX - r.left - c.ax * strip.w) / c.s + c.x, y = (e.clientY - r.top - c.ay * strip.h) / c.s + c.y; strip.g.save(); strip.g.setTransform(1, 0, 0, 1, 0, 0); const s = L.steps.find(s => strip.g.isPointInPath(STEPS[s.n - 1].path, x, y)); strip.g.restore(); return s || null; };
strip.canvas.addEventListener('pointermove', e => { const s = pick(e); if (s !== hover) { hover = s; strip.dirty = true; strip.canvas.style.cursor = s ? 'pointer' : ''; } });
strip.canvas.addEventListener('pointerleave', () => { hover = null; strip.dirty = true; });
strip.canvas.addEventListener('click', e => { const s = pick(e), d = s && document.getElementById('step' + s.n); if (d) { d.open = true; d.scrollIntoView({block: 'center'}); d.firstElementChild.focus({preventScroll: true}); } });

(function load() { const s = document.createElement('script'); s.src = 'live.js?' + Date.now(); s.onload = s.onerror = () => { s.remove(); ONLINE ? newer() : setTimeout(load, document.hidden ? 20000 : 5000); }; document.head.append(s); })();
let next = 0, asked = 0;
async function newer() {
  clearTimeout(next); next = setTimeout(newer, 90000); if (document.hidden || Date.now() - asked < 60000) return; asked = Date.now();
  for (const u of NUMBERS) try { const a = await fetch(u, {headers: {Accept: 'application/vnd.github.raw+json'}}); if (a.ok) { const d = await a.json(); if (!L || d.now > L.now) LIVE(d); return; } } catch { /* no connection: the other address, then the next round */ }
}
if (ONLINE) document.addEventListener('visibilitychange', newer);
