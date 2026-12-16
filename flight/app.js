// Flight 2512. Everything personal (names, questions, pictures) sits locked in pack.bin and opens only with the key in the link.
import { createWorld } from './world.js';
import { createSound } from './sound.js';
const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e };
const wait = ms => new Promise(r => setTimeout(r, ms));
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbwpac5Sm7c9q7q6Rvu8dLHtVKTLeF95hqXlO-YGqVuKa4G5XVPpPsoqflNnrwuzp1Zi/exec';
const url = new URL(location.href), TEST = url.searchParams.get('test') === '1', FAST = TEST && url.searchParams.get('fast') === '1', KP = TEST ? 'yaft_' : 'yaf_';
const LS = { get(k, d) { try { const v = localStorage.getItem(KP + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(KP + k, JSON.stringify(v)) } catch (e) { } } };
const hash = decodeURIComponent(location.hash.slice(1)).split('.'); let ROOM = /^[A-Z2-9]{5}$/.test(hash[0]) ? hash[0] : null, KEY = hash[1] || null; if (ROOM && KEY) LS.set('link', [ROOM, KEY]); else[ROOM, KEY] = LS.get('link', [null, null]);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const W = createWorld($('c'), { calm, low: (navigator.hardwareConcurrency || 8) < 5 }), S = createSound(); let D = null, IMG = {};

/* ---------- live state, same private room service as the trivia: answer numbers only ---------- */
let ME = LS.get('me_' + ROOM, null), here = false, P = null, lastOk = 0, hereAt = 0; const fresh = r => ({ r: r || 0, q: -1, a: {}, d: {}, s: 0 }); let st = LS.get('st_' + ROOM, null) || fresh();
const other = w => w === 'j' ? 'y' : 'j'; const g = s => String(s).replace(/\{([^|}]*)\|([^}]*)\}/g, (m, a, b) => ME === 'j' ? a : b);
const save = () => LS.set('st_' + ROOM, st); const sig = ms => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal };
function bump() { st.s = Math.max(st.s + 1, Math.floor(Date.now() / 100) - 17e9); save(); push() }
let busy = false, again = false;
async function push() { if (!here || !ROOM) return; if (busy) { again = true; return } busy = true; try { await fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ev: 'tv_sync', details: { who: ME, room: ROOM, create: true, sync: { r: st.r, q: st.q, a: st.a, d: st.d, s: st.s } }, test: TEST }), signal: sig(9000) }) } catch (e) { again = true; await wait(700) } busy = false; if (again) { again = false; push() } }
let polling = false, nextPoll = 0, fastPoll = true;
async function poll() { if (!ROOM || !ME || polling || document.visibilityState !== 'visible') return; polling = true; try { const r = await fetch(ENDPOINT + '?room=' + ROOM + '&t=' + Date.now(), { cache: 'no-store', signal: sig(9000) }), j = await r.json(); P = j; if (j && j.ok) { lastOk = Date.now(); const m = j[ME], o = j[other(ME)]; if (here && (!m || m.s < st.s) && !busy) push(); if (here && o && o.r > st.r && o.at > j.t - 60000) { st = fresh(o.r); save(); location.reload() } } else if (here && !busy) push() } catch (e) { } polling = false }
setInterval(() => { if (Date.now() >= nextPoll) { nextPoll = Date.now() + (fastPoll ? 650 : 1500); poll() } }, 250); setInterval(() => { if (here && document.visibilityState === 'visible') bump() }, 11000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { poll(); S.resume() } });
const part = () => { const o = P && P.ok && P[other(ME)]; return o && o.r === st.r ? o : null }; const near = () => { const o = part(); return !!(o && P.t - o.at < 40000) };
async function until(f, ms = 1e9) { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await wait(120) } return true }

/* ---------- unlock ---------- */
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function unlock() { const buf = new Uint8Array(await (await fetch('pack.bin')).arrayBuffer()), k = await crypto.subtle.importKey('raw', b64(KEY), 'AES-GCM', false, ['decrypt']); const x = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12)))); D = x.content; IMG = x.img; $('hb').firstChild.src = IMG.b; $('hg').firstChild.src = IMG.g }

/* ---------- small helpers ---------- */
let muted = LS.get('mute', false); const ico = () => $('mute').innerHTML = muted ? '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="#fff" stroke-width="2"/></svg>'; ico(); S.mute(muted); $('mute').onclick = () => { muted = !muted; LS.set('mute', muted); S.mute(muted); S.init(); ico() };
document.addEventListener('pointerdown', () => S.init(), { passive: true });
const show = id => ['gate', 'film', 'stage', 'sign', 'score', 'doors', 'ticket'].forEach(x => $(x).classList.toggle('off', x !== id)); const cine = v => document.body.classList.toggle('cine', v);
function bob(img) { if (calm) return; img.animate([{ transform: 'none' }, { transform: `scale(${1.035 + Math.random() * .03},${.95 + Math.random() * .02}) rotate(${(Math.random() - .5) * 5}deg)` }, { transform: 'scale(.985,1.035)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }) }
let talk = 0;
async function say(line, box = $('sub'), face) { // subtitle appears with the pilot's voice
  const id = ++talk, [h, t] = line; S.radio(); const B = h === 'b' ? $('hb') : $('hg'), O = h === 'b' ? $('hg') : $('hb'); B.classList.add('on'); O.classList.remove('on');
  box.innerHTML = ''; const n = el('i', '', D.hosts[h]), s = el('span'); box.append(n, s); const ws = t.split(' '); const sp = ws.map((w, i) => { const q = el('span'); q.textContent = w + (i < ws.length - 1 ? ' ' : ''); s.append(q); return q }); box.setAttribute && box.setAttribute('aria-label', t);
  for (let i = 0; i < sp.length; i++) { if (id !== talk) return; sp[i].classList.add('s'); const n = Math.max(1, Math.min(3, Math.round(ws[i].length / 2.2))); for (let k = 0; k < n; k++) { if (id !== talk) return; S.babble(h, i + k); bob(face || B.firstChild); await wait(FAST ? 4 : 92) } await wait(FAST ? 2 : /[.?!,:]$/.test(ws[i]) ? 230 : 26) }
  if (id === talk) await wait(FAST ? 40 : 520 + t.length * 15); if (id === talk) B.classList.remove('on');
}
function place(t) { const p = $('place'); p.textContent = t; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(place.t); place.t = setTimeout(() => p.classList.remove('on'), 3600) }
const KMT = 10864; const arc = $('arc1'); let aL = 0;
function route(f) { $('hud').classList.remove('off'); if (!aL) { aL = arc.getTotalLength(); arc.style.strokeDasharray = '1'; arc.setAttribute('pathLength', '1') } arc.style.strokeDashoffset = 1 - f; const a = route.k || 0, b = Math.round(KMT * (1 - f)), t0 = performance.now(); route.k = b; const go = n => { const k = Math.min(1, (n - t0) / 2600), v = Math.round((a || KMT) + (b - (a || KMT)) * (1 - Math.pow(1 - k, 3))); $('km').textContent = v.toLocaleString('en-US') + ' km'; if (k < 1) requestAnimationFrame(go) }; requestAnimationFrame(go) }
async function wipe(f) { S.whoosh(1.2, .55); if (calm) { W.fade(0, 4); await wait(260); f(); W.fade(1, 3); return } const t0 = performance.now(); await new Promise(r => { const k = n => { const x = (n - t0) / 360; W.S.white = Math.min(1, x * x); x < 1 ? requestAnimationFrame(k) : r() }; requestAnimationFrame(k) }); f(); W.S.white = 1.15 }

/* ---------- the stretches of the route ---------- */
const N = { A: 110, B: 123.5, C: 130.8, D: 146.8, E: 164.8, F: 174.6, G: 196 };
const LEG = [
  { l: 'sunset', s: 'chase', sp: 12, pad: [N.D / 2, N.A, N.D, N.F], pl: [293.7, 0, 349.2, 0, 440, 0, 349.2, 0], bpm: 92 },
  { l: 'moon', s: 'side', sp: 10, pad: [N.A / 2, N.A, N.C, N.E], pl: [220, 329.6, 0, 261.6, 0, 329.6, 440, 0], bpm: 88 },
  { l: 'aurora', s: 'tail', sp: 9, pad: [N.F / 2, N.F, N.A, N.C * 2], pl: [349.2, 0, 523.3, 440, 0, 523.3, 698.5, 0], bpm: 84 },
  { l: 'storm', s: 'tail', sp: 17, pad: [N.D / 2, N.D, N.F, N.A * .5], pl: [146.8, 146.8, 0, 174.6, 146.8, 0, 207.7, 196], bpm: 118, rain: 1 },
  { l: 'ice', s: 'hero', sp: 10, pad: [N.C / 2, N.C, N.G, N.E], pl: [523.3, 0, 392, 0, 659.3, 0, 587.3, 0], bpm: 86 },
  { l: 'deep', s: 'far', sp: 11, pad: [N.E / 2, N.E, N.B, N.G], pl: [329.6, 0, 493.9, 392, 0, 493.9, 587.3, 0], bpm: 96 },
  { l: 'dawn', s: 'chase', sp: 12, pad: [N.G / 2, N.G, N.B, N.D], pl: [392, 493.9, 0, 587.3, 0, 493.9, 784, 0], bpm: 92 },
  { l: 'seattle', s: 'land', sp: 7, pad: [N.D / 2, N.A, N.D, 185], pl: [293.7, 370, 440, 0, 587.3, 440, 370, 0], bpm: 92, rain: .7 }];
function fly(i, cut) { const L = LEG[i]; const f = () => { W.cut(L.l, L.s); W.S.tSpeed = L.sp; W.S.speed = L.sp * 2.2; W.S.tBank = 0 }; S.engine(.2, 260); S.rain(L.rain || 0); S.pad(L.pad); S.pulse(null); route((i + .5) / 9); place(D.legs[i]); if (cut) { f(); return Promise.resolve() } return wipe(f) }

/* ---------- film ---------- */
let skip = null;
async function film() {
  show('film'); cine(true); $('hud').classList.add('off'); const ft = $('ft'), F = D.film; let dead = false; skip = () => { dead = true }; setTimeout(() => $('skip').classList.remove('off'), 2500); $('skip').onclick = () => skip && skip();
  const put = (c, t, h) => { ft.innerHTML = ''; if (!t && !h) return; const e = el('span', c, h); if (t) e.textContent = t; ft.append(e) }; const w = async ms => { const t = Date.now(); while (!dead && Date.now() - t < (FAST ? ms / 12 : ms)) await wait(30); if (dead) throw 0 };
  try {
    W.S.fade = 0; W.fade(0); S.heart(2); await w(1900);
    W.cut('telaviv', 'city', true); W.S.speed = W.S.tSpeed = 5; W.fade(1, .7); S.engine(.05, 160, 1); S.pad([55, 110, 130.8], .05); await w(500); put('w', F.a); S.boom(.5); await w(3000);
    W.fade(0, 4); S.heart(1); await w(420); W.cut('seattle', 'land', true); W.S.sky = W.S.tSky = -46; W.S.speed = W.S.tSpeed = 2.5; W.fade(1, 1.4); S.rain(1); await w(250); put('w', F.b); S.boom(.5); await w(3000);
    W.fade(0, 4); S.rain(0); put(); S.riser(1.5); await w(520); W.cut('moon', 'far'); W.S.cp.set(2.2, .7, -14); W.S.cl.set(0, .3, 0); W.S.shotK = .02; W.S.speed = W.S.tSpeed = 20; W.event('flyby'); W.fade(1, 5); S.flyby(); await w(1050); W.S.shake = .9; S.braam(43.6); put('w num', F.km); await w(2700); W.S.shotK = 1.4;
    W.fade(0, 4); await w(380); W.cut('ice', 'hero'); W.S.tSpeed = 10; W.fade(1, 2); S.engine(.2); put('faces', '', `<img src="${IMG.b}" alt=""><img src="${IMG.g}" alt="">`); const c1 = el('span', 'w'); c1.textContent = F.c; ft.append(c1); S.whoosh(.8); await w(700); S.hit(.8); await w(1500); c1.style.animation = 'none'; c1.textContent = F.c2; c1.style.fontSize = 'clamp(28px,8.2vw,44px)'; S.boom(.4); await w(2000);
    S.pulse([146.8, 146.8, 174.6, 146.8, 207.7, 196, 174.6, 146.8], 132, .09); S.riser(2.9);
    W.cut('storm', 'chase'); W.event('strike'); put('slam', F.f1); S.hit(1); await w(780); W.cut('aurora', 'tail'); W.S.shake = .6; put('slam', F.f2); S.hit(1); await w(780); W.cut('deep', 'chase'); W.event('fire'); put('slam', F.f3); S.hit(1); await w(780); W.cut('dawn', 'chase'); put(); await w(300); W.cut('storm', 'front'); W.event('strike'); await w(260); W.cut('sunset', 'high'); await w(260); W.fade(0, 12); S.pulse(null); put(); await w(520);
    W.cut('deep', 'chase'); W.S.tSpeed = 14; W.fade(1, 3); W.S.white = .8; W.heart(0, 2.2, -12, [3, .5, 1.3]); S.braam(36.7, 5, .6); S.pad([73.4, 110, 146.8, 174.6], .07); put('title', '', `<b>${F.t}</b><span>${F.ts}</span><small>${F.tag}</small>`); await w(5500);
  } catch (e) { if (e) console.error(e) }
  skip = null; $('skip').classList.add('off'); ft.innerHTML = ''; W.S.shotK = 1.4; W.S.sky = W.S.tSky = -70; cine(false); S.pulse(null); W.fade(1, 3); S.rain(0);
}

/* ---------- hello + signature ---------- */
async function hello() { W.cut('sunset', 'chase'); W.S.tSpeed = 12; S.engine(.2, 260); S.pad(LEG[0].pad); show('stage'); $('ask').classList.add('off'); $('panel').innerHTML = ''; $('foot').innerHTML = ''; S.chime(); await wait(FAST ? 50 : 700); for (const l of D.hello) await say(l) }
async function sign() {
  const X = D.sign; if (st.d[0] && (ME === 'j' || (part() && part().d[0]))) return; await say(X.say); show('sign'); const s = $('sign'); s.innerHTML = ''; S.whoosh(.6, .3); setTimeout(() => S.hit(.5), 330);
  const f = el('div', 'form', `<table>${X.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p>${X.rule}</p>`); const t = el('div', 'row', `<img src="${IMG[ME === 'j' ? 'g' : 'b']}" alt=""><b>${ME === 'j' ? X.j : X.y}</b>`); s.append(f, t);
  if (ME === 'j') { const h = el('button', '', `<svg class="r" viewBox="0 0 132 132"><circle cx="66" cy="66" r="62"/></svg><svg class="f" viewBox="0 0 64 64"><path d="M14 40c-2-18 5-28 18-28s20 10 18 26M20 46c-1-18 2-27 12-27s13 10 11 28M27 51c0-16 0-24 5-24s6 8 4 25M9 30C12 14 20 6 32 6s21 9 23 22"/></svg>`); h.id = 'hold'; h.setAttribute('aria-label', X.btn); const lb = el('div', '', X.btn); lb.style.fontWeight = 700; s.append(h, lb); const c = h.querySelector('circle'); let v = 0, dn = false, done; const pr = new Promise(r => done = r); const d = e => { e.preventDefault(); dn = true }, u = () => dn = false; h.addEventListener('pointerdown', d); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => h.addEventListener(k, u)); h.addEventListener('contextmenu', e => e.preventDefault()); h.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') dn = true }); h.addEventListener('keyup', u);
    let last = performance.now(), tk = 0; const loop = n => { const dt = (n - last) / 1000; last = n; v = Math.max(0, Math.min(1, v + (dn ? dt / 1.15 : -dt * 1.6))); c.style.strokeDashoffset = 390 * (1 - v); if (dn && (tk += dt) > .09) { tk = 0; S.tick() } v < 1 ? requestAnimationFrame(loop) : done() }; requestAnimationFrame(loop); await pr; st.d[0] = 1; bump(); h.remove(); lb.remove() }
  else { t.append(el('span', 'dots')); await until(() => part() && part().d[0], 90000); st.d[0] = 1; bump() }
  f.append(el('div', 'stampd', X.done)); S.stamp(); W.S.shake = .5; await wait(FAST ? 80 : 1500); show('stage'); await say(X.after);
}

/* ---------- a question ---------- */
function masks() { if (calm) return; const m = el('div'); m.id = 'mask'; [12, 39, 67].forEach((x, i) => { m.innerHTML += `<svg style="left:${x}%;animation-delay:${i * .09}s" viewBox="0 0 74 260"><path d="M37 0 C30 60 44 110 37 178" stroke="#e9edf5" stroke-width="3" fill="none"/><path d="M15 178h44l-6 46q-16 14-32 0z" fill="#ffc83d"/><ellipse cx="37" cy="178" rx="22" ry="7" fill="#b27c0f"/><path d="M19 214q18 12 36 0l2 22q-20 22-40 0z" fill="#eef3fb88"/></svg>` }); document.body.append(m); setTimeout(() => m.remove(), 3600) }
async function ask(i) {
  const Q = D.qs[i], U = D.ui, L = LEG[i]; show('stage'); const own = Q.who === 'both' || Q.who === ME; $('ask').classList.add('off'); const pn = $('panel'), ft = $('foot'); pn.innerHTML = ''; ft.innerHTML = ''; pn.className = '';
  if (st.a[i] == null) await say(Q.in); S.pulse(L.pl, L.bpm, .045);
  const ab = $('about'); ab.className = Q.who; ab.textContent = Q.who === 'both' ? U.both : Q.who === 'j' ? U.forj : U.fory; $('q').textContent = own ? Q.q : Q.q2; $('ask').classList.remove('off'); $('ask').style.animation = 'none'; void $('ask').offsetWidth; $('ask').style.animation = '';
  const keys = Q.o.map((o, k) => { const b = el('button', 'key'); b.dataset.k = k; b.style.setProperty('--i', k); b.textContent = g(o); b.append(el('span', 'tg')); pn.append(b); return b }); if (!own) ft.textContent = g(U.guess);
  const tag = (k, w) => { keys[k] && keys[k].querySelector('.tg').append(el('b', w, D.names[w])) };
  if (st.a[i] == null) await new Promise(r => keys.forEach((b, k) => b.onclick = () => { if (st.a[i] != null) return; st.a[i] = k; st.q = Math.max(st.q, i); bump(); S.click(); r() })); S.lamp(); pn.classList.add('lock'); keys[st.a[i]].classList.add('mine'); tag(st.a[i], ME); navigator.vibrate && navigator.vibrate(18);
  const got = () => part() && part().a[i] != null; let solo = false;
  if (!got()) { fastPoll = true; ft.innerHTML = `<span class="dots">${g(U.wait)}</span>`; W.event('wait'); const t0 = Date.now(); let n = 0, talking = false; while (!got() && !solo) { await wait(120); const el0 = Date.now() - t0; if (!FAST && !talking && el0 > 16000 + n * 15000 && n < 4) { talking = true; const a = D.nag[other(ME)]; say(a[n++ % a.length]).then(() => talking = false) } if (el0 > 45000 && !near() && !ft.querySelector('button')) { const b = el('button', 'txt', U.next); b.onclick = () => solo = true; ft.append(b) } } W.event('go') }
  // reveal
  const mine = st.a[i], his = got() ? part().a[i] : null, truth = Q.who === 'both' ? mine : own ? mine : (his == null ? mine : his), same = his != null && mine === his; S.pulse(null); ft.innerHTML = ''; S.riser(.9); await wait(FAST ? 60 : 900); if (his != null) { keys[his].classList.add('his'); tag(his, other(ME)) }
  keys.forEach((b, k) => { if (same && k === mine) b.classList.add('hit'); else if (k !== mine && k !== his) b.classList.add('dim') }); if (same) { W.event('match'); S.good() } else if (his != null) { W.event('miss'); S.bad(); if (i === 2 || i === 5) masks() } S.lamp(); $('about').textContent = his == null ? '' : Q.who === 'both' ? (same ? U.same : U.diff) : (same ? U.hit : U.nohit); await wait(FAST ? 80 : 1000);
  await say(Q.who === 'both' && !same && his != null ? Q.x : Q.r[truth]); if (Q.fire === truth) { $('stage').style.opacity = 0; $('stage').style.transition = 'opacity .5s'; W.event('fire'); await wait(FAST ? 300 : 4700); $('stage').style.opacity = 1 }
  if (i === 6 && same) W.event('heart'); const b = el('button', 'cta', i === 7 ? U.land : U.next); b.id = 'next'; ft.innerHTML = ''; ft.append(b); let go = false; b.onclick = () => { go = true; S.click() }; await until(() => go || (part() && part().q > i)); b.disabled = true; st.q = i + 1; bump();
}
W.ev.onThunder = () => S.thunder(); W.ev.onPop = () => S.pop();

/* ---------- landing, score, doors, ticket ---------- */
const matches = () => { const p = part(); let n = 0; for (let i = 0; i < 8; i++)if (p && st.a[i] != null && p.a[i] === st.a[i]) n++; return n };
async function landing() { show('stage'); $('ask').classList.add('off'); $('panel').innerHTML = ''; $('foot').innerHTML = ''; S.chime(); W.S.tSky = -40; W.S.tSpeed = 10; S.engine(.3, 420, 1.5); await say(D.end[0]); cine(true); show('none'); $('hud').classList.add('off'); S.riser(2.4); W.S.tpy = -.6; W.S.tSky = -27; W.S.sky = Math.max(W.S.sky, -50); await wait(FAST ? 200 : 2500); S.touch(); W.S.shake = 1.5; W.S.white = 1; W.S.tSpeed = 1.2; route(1); $('hud').classList.add('off'); S.engine(.07, 180, 1.2); await wait(FAST ? 100 : 1900); S.braam(36.7, 4, .4); W.heart(-2, 4.4, -13, [3, .5, 1.3]); W.event('fire'); S.pad([73.4, 146.8, 185, 220], .06); await wait(FAST ? 100 : 2600); cine(false); show('stage'); await say(D.end[1]);
  const n = matches(), X = D.score; show('score'); $('score').innerHTML = `<span>${X.t}</span><b>${n}</b><span>${X.of}</span><p>${n < 3 ? X.lo : n < 6 ? X.mid : X.hi}</p>`; S.hit(1); S.good(); const b = el('button', 'cta', D.doors.go); $('score').append(b); await new Promise(r => b.onclick = r); S.click() }
const ART = { 1: '<svg viewBox="0 0 320 280"><circle cx="232" cy="70" r="44" fill="#fff3b0"/><path d="M0 178h320v102H0z" fill="#1fb5c9"/><path d="M0 178q40 12 80 0t80 0 80 0 80 0v16H0z" fill="#9ff0f2"/><path d="M0 232q150-44 320 6v42H0z" fill="#ffe2a0"/><path d="M96 244q18-84 2-152l15-3q22 78 6 156z" fill="#8a5a2c"/><g fill="#168a4b"><path d="M106 92q-62-44-98 16 52-24 98-10z"/><path d="M106 92q62-50 102 8-54-20-102-4z"/><path d="M106 92q-20-72-78-62 46 14 74 62z"/><path d="M106 92q24-74 84-56-50 8-80 58z"/></g><circle cx="98" cy="104" r="11" fill="#5d3716"/><circle cx="118" cy="106" r="11" fill="#6f441d"/></svg>', 2: (() => { let s = ''; const c = ['#fff', '#7fe0ff', '#ffe066', '#7dffb0', '#c9152b']; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 66 + (i * 17) % 46; s += `<rect x="-9" y="-3" width="18" height="6" rx="3" fill="${c[i % 5]}" transform="translate(${160 + Math.cos(a) * r} ${160 + Math.sin(a) * r}) rotate(${i * 67})"/>` } let w = 'M'; for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.283, r = 122 + 7 * Math.sin(a * 8); w += `${(160 + Math.cos(a) * r).toFixed(1)} ${(160 + Math.sin(a) * r).toFixed(1)} ` } return `<svg viewBox="0 0 320 320"><g class="spin"><path fill-rule="evenodd" d="M160 16a144 144 0 1 0 .1 0zM160 116a44 44 0 1 1-.1 0z" fill="#d88f3f"/><path fill-rule="evenodd" d="${w}zM160 108a52 52 0 1 1-.1 0z" fill="#ff6fa5"/><path d="M66 118a104 104 0 0 1 72-60" stroke="#ffd0e2" stroke-width="10" stroke-linecap="round" fill="none"/>${s}</g></svg>` })() };
async function doors() {
  const X = D.doors, seen = LS.get('seen_' + ROOM + st.r, {}); W.cut('seattle', 'hero'); W.S.sky = W.S.tSky = -40; W.S.hidePlane = true; W.S.tSpeed = 1; W.fade(.45, 1); show('doors'); const s = $('doors'); s.innerHTML = `<h2>${X.t}</h2>`; const pr = el('div', 'pair'); s.append(pr); const bx = el('div', 'sayt'); s.append(bx); let pick; const pp = new Promise(r => pick = r);
  [1, 2].forEach(n => { const d = el('button', 'door' + (seen[n] ? ' seen' : ''), `<span class="leaf"><i class="win"></i><i class="lev"></i><em>${X['d' + n]}</em></span>`); d.style.setProperty('--g', n === 1 ? '#ffc04d' : '#ff5c9d'); d.dataset.d = n; d.onclick = () => { if (pr.classList.contains('go')) return; pr.classList.add('go'); d.classList.add('open'); talk++; S.door(); S.riser(1.6); pick(n) }; pr.append(d) }); if (!seen[1] && !seen[2]) say(X.say, bx);
  const n = await pp; await wait(FAST ? 100 : 2000); seen[n] = 1; LS.set('seen_' + ROOM + st.r, seen); return reveal(n, seen[1] && seen[2] && !LS.get('both_' + ROOM + st.r, 0));
}
async function reveal(n, both) {
  const X = D.doors, R = X['r' + n], T = D.ticket; show('ticket'); const s = $('ticket'); s.innerHTML = ''; const gag = el('div', 'gag', ART[n] + `<h3>${R.a}</h3>`); gag.style.setProperty('--bg', n === 1 ? 'linear-gradient(#49c8f0,#ffd9a0)' : 'radial-gradient(circle at 50% 42%,#ff9cc4,#7d1450)'); s.append(gag); S.good(); await wait(FAST ? 100 : 2300); S.glitch(); gag.classList.add('no'); gag.querySelector('h3').textContent = R.b; await wait(FAST ? 100 : 1900); S.whoosh(.7); gag.remove(); if (both) LS.set('both_' + ROOM + st.r, 1);
  s.innerHTML = `<div class="pass"><div class="hd"><b>${T.air}</b><span>${T.cls}</span></div><div class="rt"><span>TLV</span><svg viewBox="0 0 70 40"><path d="M2 22 60 17q10 2 0 7L2 27zM24 20 38 2h7l-8 17zM24 27l14 12h7l-8-13zM4 22 0 10h5l7 11z"/></svg><span>SEA</span></div><dl><div><dt>${T.pax}</dt><dd>${T.paxv}</dd></div><div><dt>${T.out}</dt><dd>${T.outv}</dd></div><div><dt>${T.back}</dt><dd>${T.backv}</dd></div><div><dt>${T.seat}</dt><dd><bdi>${T.seatv}</bdi></dd></div><div class="w2"><dt>${T.gate}</dt><dd>${T.gatev}</dd></div></dl><div class="cut"></div><div class="bc"></div><div class="foil"></div></div>`; S.print(); const bx = el('div', 'sayt'), im = el('img'); s.append(bx); await wait(FAST ? 50 : 1300); S.good(); W.event('fire');
  const a = el('a', 'cta', T.btn); a.href = T.url; a.target = '_blank'; a.rel = 'noopener'; a.id = 'fly'; s.append(a, el('div', 'fine', T.fine), el('div', 'est', `${T.esta} <a href="${T.estau}" target="_blank" rel="noopener">${T.estab}</a>`)); const bk = el('button', 'txt', LS.get('both_' + ROOM + st.r, 0) || both ? X.back2 : X.back); bk.id = 'back'; s.append(bk); const p = new Promise(r => bk.onclick = r); const line = both ? X.both : R.say; const box = el('div'); bx.append(box); im.src = IMG[line[0]]; im.alt = ''; bx.prepend(im); bx.className = 'sayt'; say(line, box, im); await p; talk++; S.click();
}

/* ---------- boarding ---------- */
function gate() {
  return new Promise(res => {
    const G = D.gate, s = $('gate'); show('gate'); W.cut('sunset', 'high'); W.S.tSpeed = 9; W.fade(1, .8); const h1 = `<h1>${D.film.t}<small>${D.film.ts}</small></h1>`; let iv = 0;
    const who = () => { s.innerHTML = h1 + `<h2>${G.t}</h2>`; const t = el('div', 'two'); ['j', 'y'].forEach((w, i) => { const b = el('button', 'key', G[w]); b.id = 'is' + w; b.style.setProperty('--i', i); b.onclick = () => { ME = w; LS.set('me_' + ROOM, w); S.click(); poll(); board() }; t.append(b) }); s.append(t) };
    const board = () => { const started = st.q >= 0 || st.d[0]; s.innerHTML = h1 + `<h2>${g(G.hi)}</h2><div>${G.tip}</div>`; const b = el('button', 'cta', started ? G.cont : G.go); b.id = 'go'; const lm = el('div', 'lamps', `<span id="lj">${D.names.j}</span><span id="ly">${D.names.y}</span>`), x = el('button', 'txt', g(G.swap)); x.onclick = () => { ME = null; here = false; who() }; s.append(lm, b, x); if (started) { const r = el('button', 'txt', G.again); r.onclick = () => { st = fresh(st.r + 1); here = true; bump(); r.remove(); b.textContent = G.go; b.click() }; s.append(r) }
      clearInterval(iv); iv = setInterval(() => { $('l' + other(ME)) && $('l' + other(ME)).classList.toggle('on', near()) }, 200);
      b.onclick = async () => { if (b.disabled) return; S.init(); S.click(); here = true; hereAt = Date.now(); st.d[9] = 1; bump(); b.disabled = true; x.remove(); s.querySelectorAll('.txt').forEach(e => e.remove()); $('l' + ME).classList.add('on'); S.engine(.1, 200); S.pad([55, 82.4, 110, 130.8], .04); const resume = st.q >= 0 || st.d[0]; if (!resume) { b.textContent = g(G.wait); b.classList.add('dots'); let solo = false; const t = setTimeout(() => { const o = el('button', 'txt', G.solo); o.onclick = () => solo = true; s.append(o) }, 60000); await until(() => solo || (near() && part().d[9])); clearTimeout(t); clearInterval(iv); bump(); for (let n = 3; n > 0; n--) { s.innerHTML = `<div class="cnt">${n}</div>`; S.hit(.5 + (3 - n) * .2); await wait(FAST ? 60 : 900) } } clearInterval(iv); s.innerHTML = ''; res(resume) } };
    ME ? board() : who()
  })
}
async function main() {
  W.S.fade = 0; W.start();
  if (!ROOM || !KEY) { $('gate').innerHTML = '<h1>טיסה 2512</h1><h2>צריך את הלינק המלא כדי לעלות</h2>'; W.cut('moon', 'side'); W.fade(1, .6); return }
  try { await unlock() } catch (e) { $('gate').innerHTML = '<h1>טיסה 2512</h1><h2>הלינק נחתך בדרך. צריך לפתוח אותו שוב מההודעה</h2>'; W.cut('moon', 'side'); W.fade(1, .6); return }
  const resume = await gate(); if (!resume) { await film(); await hello() } if (!st.d[0]) await sign(); if (st.q < 0) { st.q = 0; bump() }
  for (let i = Math.max(0, st.q); i < 8; i++) { await fly(i, i === 0 && !resume); await ask(i) } if (!(resume && st.d[1])) { if (resume) await fly(7, true); await landing() } st.d[1] = 1; bump(); fastPoll = false; route(1); while (true) await doors();
}
if (TEST) window.FL = { st: () => st, W, S, P: () => P, skip: () => skip && skip() };
main();
