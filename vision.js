'use strict';
/* ---------- the drive ---------- */
const drive = document.querySelector('#drive'), stops = [...drive.querySelectorAll('.stop')], kerb = drive.querySelector('.kerb'), mark = kerb.querySelector('b'), kmText = kerb.querySelector('i');
stops.forEach(s => { s.km = +s.dataset.km; s.focus = PLACES[s.dataset.at]?.at || roadAt(s.km); s.plate = s.firstElementChild; });
let kmNow = 0, title = 1, off = 0;

new Stage(drive, (at, st) => {
  const H1 = st.h, keys = stops.map(s => ({a: s.offsetTop - H1 * .45, b: s.offsetTop + s.offsetHeight - H1 * 1.25, s})); let i = keys.findIndex(k => at < k.b); if (i < 0) i = keys.length - 1;
  const k = keys[i], before = keys[i - 1], of = (key) => ({x: key.s.focus[0], y: key.s.focus[1], s: span(st, +key.s.dataset.w), ax: st.wide ? .56 : .5, ay: +key.s.dataset.ay - (st.wide ? 0 : .05)}), to = of(k), from = before ? of(before) : start(st), a = before ? before.b : H1 * .12;
  const t = ease(clamp((at - a) / Math.max(1, k.a - a))), kmA = before ? before.s.km : 0; kmNow = mix(kmA, k.s.km, t); title = 1 - clamp(at / (H1 * .5)); off = k.s.classList.contains('last') ? t : 0;
  let x, y; if (before && k.s.km > kmA) { const p = roadAt(kmNow), pa = roadAt(kmA), pb = roadAt(k.s.km); x = p[0] + mix(from.x - pa[0], to.x - pb[0], t); y = p[1] + mix(from.y - pa[1], to.y - pb[1], t); } else { const f = before ? t : Math.pow(t, .6); x = mix(from.x, to.x, f); y = mix(from.y, to.y, f); }
  return {x, y, s: Math.exp(mix(Math.log(from.s), Math.log(to.s), t)) * (1 - (before ? .3 : 0) * Math.sin(Math.PI * t)), ax: mix(from.ax, to.ax, t), ay: mix(from.ay, to.ay, t)};
}, st => {
  const p = roadAt(kmNow);
  st.inPicture((g, u) => { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#14181a'; g.lineWidth = 3 * u; g.stroke(ROAD); if (kmNow > 0) { const done = pathOf([[...ROUTE.slice(0, p[2] + 1), p]]); g.lineWidth = 8 * u; g.strokeStyle = '#fff'; g.stroke(done); g.lineWidth = 5 * u; g.strokeStyle = RED; g.stroke(done); } g.beginPath(); g.arc(p[0], p[1], 8 * u, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 3 * u; g.strokeStyle = '#fff'; g.stroke(); });
  const far = title, near = 1 - clamp(title * 2); for (const k of st.wide ? ['cyan', 'airport', 'safa', 'sharif'] : ['safa', 'sharif']) st.sign(PLACES[k], far, k === 'safa' ? 40 : 54);
  if (near) for (const k in PLACES) { const [x] = st.screen(PLACES[k].at), edge = clamp(Math.min(x, st.w - x) / 160); st.sign(PLACES[k], near * edge, 56); }
  mark.style.right = kmNow / CITY.km * 100 + '%'; kmText.textContent = `km ${Math.round(kmNow)}`; kmText.style.left = clamp((1 - kmNow / CITY.km) * st.w - kmText.offsetWidth / 2, 12, st.w - kmText.offsetWidth - 12) + 'px'; kerb.style.opacity = near * (1 - off);
  for (const s of stops) { const r = s.plate.getBoundingClientRect(), pin = st.h - r.height - st.h * (st.wide ? .13 : .09); s.plate.style.opacity = clamp(1 - (pin - r.top) / (st.h * .16)); }
});

/* ---------- the order ---------- */
const order = document.querySelector('#order'), list = order.querySelector('ol'), share = order.querySelector('.share'), whole = STEPS.at(-1).sum;
list.innerHTML = STEPS.map(s => `<li><div class="plate"><p class="km">Step ${s.n} of ${STEPS.length}${s.n === 1 ? ', most of it in the game now' : ''}</p><h2>${s.en} <span lang="ar" dir="rtl">${s.ar}</span></h2><p>${s.n === 1 ? 'The start: 11 of 14 km² stand in the game, with streets, shops, traffic and people. The south end comes next.' : `Adds ${s.km2} km² and ${s.houses.toLocaleString('en')} buildings. The map is then ${s.sum} of ${whole} km².`}</p></div></li>`).join('');
share.innerHTML = STEPS.map(s => `<span style="flex:${s.km2}"></span>`).join(''); const items = [...list.children], bars = [...share.children]; let grown = 0;
new Stage(order, (at, st) => {
  const top = list.offsetTop; grown = clamp((at + st.h * .77 - top) / items[0].offsetHeight, 0, STEPS.length); const c = start(st); if (st.wide) return {...c, ay: .47};
  const n = clamp(Math.ceil(grown) - 1, 0, STEPS.length - 1), q = STEPS[n].at, o = STEPS[Math.max(0, n - 1)].at, t = ease(clamp((grown - n) * 2)); return {x: mix(o[0], q[0], t), y: 4300, s: st.w / 8600, ax: .5, ay: .42};
}, st => {
  st.inPicture((g, u) => { STEPS.forEach((s, i) => { const lit = clamp((grown - i) * 2.4); s.path && (g.globalAlpha = .7 * (1 - lit), g.fillStyle = '#1b2327', g.fill(s.path), g.globalAlpha = 1); }); const n = Math.ceil(grown) - 1; if (n >= 0) { g.lineWidth = 3.5 * u; g.strokeStyle = RED; g.lineJoin = 'round'; g.stroke(STEPS[Math.min(n, STEPS.length - 1)].path); } });
  bars.forEach((b, i) => { b.className = i < Math.ceil(grown) - 1 ? 'on' : i < Math.ceil(grown) ? 'now' : ''; });
  for (const li of items) { const e = li.firstElementChild, r = e.getBoundingClientRect(), pin = st.h - r.height - st.h * .07; e.style.opacity = clamp(1 - (pin - r.top) / (st.h * .09)); }
});

document.querySelectorAll('.slide input').forEach(i => i.addEventListener('input', () => i.parentElement.style.setProperty('--cut', i.value + '%')));
