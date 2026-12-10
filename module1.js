/* ═══════════════════════════════════════════════════════════════════════════
   SAS MODULE 1 · production controller
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const CFG = window.SAS_CONFIG || { MOVIE_SRC: '', MOVIE_POSTER: '' };
const MAXLEN = 42, PEEK_MS = 1200, REMASK_MS = 3000;
const JKEY = 'sas_journey_v3', PKEY = 'sas_prefs_v3';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOW = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
if (LOW) document.body.classList.add('low-mem');

/* ── storage ───────────────────────────────────────────────────────────── */
const rd = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } };
const wr = (k, p, d) => { try { const n = { ...rd(k, d), ...p }; localStorage.setItem(k, JSON.stringify(n)); return n; } catch { return d; } };
const JD = { verified: false, screen: 'screenIntro' }, PD = { muted: false, coachSeen: false, resizeSeen: false };
const journey = () => rd(JKEY, JD), prefs = () => rd(PKEY, PD);
const saveJ = p => wr(JKEY, p, JD), saveP = p => wr(PKEY, p, PD);
const clearJ = () => { try { localStorage.removeItem(JKEY); } catch {} };

/* ── grain tile (H2) ───────────────────────────────────────────────────── */
(function grain() {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), img = x.createImageData(128, 128), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = 120 + Math.random() * 135; d[i] = d[i+1] = d[i+2] = v; d[i+3] = 255; }
    x.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL('image/png')})`);
  } catch {}
})();

/* ── toast + bottom stack (H7) ─────────────────────────────────────────── */
let toastT = 0, stackRaf = 0;
function syncStack() {
  if (stackRaf) return;
  stackRaf = requestAnimationFrame(() => {
    stackRaf = 0;
    const coach = $('#iosCoachMark'), kp = $('#gateKeypad');
    const kpH = (document.body.classList.contains('keypad-open') && kp) ? kp.offsetHeight : 0;
    const coachH = (coach && !coach.hidden) ? coach.offsetHeight + 12 : 0;
    if (coach && !coach.hidden) coach.style.bottom = `calc(max(16px, env(safe-area-inset-bottom)) + ${kpH}px)`;
    document.documentElement.style.setProperty('--toast-lift', (kpH + coachH) + 'px');
  });
}
function toast(msg, tone = '', ms = 2600, action) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.className = 'toast show' + (tone ? ' ' + tone : '');
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.label;
    b.addEventListener('click', action.fn); el.appendChild(b); }
  clearTimeout(toastT); syncStack();
  toastT = setTimeout(() => el.classList.remove('show'), ms);
}
const buzz = p => { if (navigator.vibrate) { try { navigator.vibrate(p); } catch {} } };

/* ── audio (persisted mute) ────────────────────────────────────────────── */
let ac = null, room = null, muted = !!prefs().muted;
function ctx() {
  if (muted) return null;
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
const live = () => { const c = ctx(); return c && c.state !== 'suspended' ? c : null; };
function roomOn() { if (muted || room) return; const c = live(); if (!c) return;
  const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sine'; o.frequency.value = 64; f.type = 'lowpass'; f.frequency.value = 120; g.gain.value = .014;
  o.connect(f).connect(g).connect(c.destination); o.start(); room = o; }
function roomOff() { if (!room) return; try { room.stop(); room.disconnect(); } catch {} room = null; }
function bass() { const c = live(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(32, t + 2.2);
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.28, t + .35); g.gain.exponentialRampToValueAtTime(.001, t + 2.8);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 2.9); }
function thock(row = 1) { const c = live(); if (!c) return; const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(165 - row * 14, t); o.frequency.exponentialRampToValueAtTime(58, t + .045);
  g.gain.setValueAtTime(.11, t); g.gain.exponentialRampToValueAtTime(.001, t + .055);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + .06);
  const k = c.createOscillator(), kg = c.createGain(); k.type = 'triangle'; k.frequency.setValueAtTime(1100 + row * 90, t);
  kg.gain.setValueAtTime(.025, t); kg.gain.exponentialRampToValueAtTime(.001, t + .024);
  k.connect(kg).connect(c.destination); k.start(t); k.stop(t + .03); }
function clunk() { const c = live(); if (!c) return; const t = c.currentTime;
  [0, .09].forEach((d, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(i ? 78 : 110, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + .08);
    g.gain.setValueAtTime(.18, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .09);
    o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + .1); }); }
function symphony() { const c = live(); if (!c) return; const t = c.currentTime, dur = .48;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = c.createBufferSource(); n.buffer = b;
  const f = c.createBiquadFilter(); f.type = 'bandpass';
  f.frequency.setValueAtTime(850, t); f.frequency.exponentialRampToValueAtTime(5800, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(.002, t); g.gain.exponentialRampToValueAtTime(.2, t + dur);
  n.connect(f).connect(g).connect(c.destination); n.start(t); n.stop(t + dur);
  const at = t + dur, s = c.createOscillator(), sg = c.createGain(); s.type = 'sine';
  s.frequency.setValueAtTime(60, at); s.frequency.exponentialRampToValueAtTime(30, at + .85);
  sg.gain.setValueAtTime(.32, at); sg.gain.exponentialRampToValueAtTime(.001, at + .95);
  s.connect(sg).connect(c.destination); s.start(at); s.stop(at + 1);
  [523.25, 659.25, 783.99].forEach((fr, i) => { const o = c.createOscillator(), og = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(fr, at + i * .06);
    og.gain.setValueAtTime(.07, at + i * .06); og.gain.exponentialRampToValueAtTime(.001, at + i * .06 + .65);
    o.connect(og).connect(c.destination); o.start(at + i * .06); o.stop(at + i * .06 + .7); }); }
function clatter() { const c = live(); if (!c) return; const t = c.currentTime;
  for (let i = 0; i < 4; i++) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square';
    o.frequency.setValueAtTime(240, t + i * .045); g.gain.setValueAtTime(.025, t + i * .045);
    g.gain.exponentialRampToValueAtTime(.001, t + i * .045 + .02);
    o.connect(g).connect(c.destination); o.start(t + i * .045); o.stop(t + i * .045 + .025); } }

/* ── fullscreen (honest iOS) + install (B2) ────────────────────────────── */
const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let gestured = false, deferredPrompt = null;
function fsSync() { const b = $('#utilFsBtn'); if (!b) return;
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen'); }
function coach(force) { const c = $('#iosCoachMark'); if (!c) return;
  if (!force && prefs().coachSeen) return; c.hidden = false; syncStack(); }
async function goFS(fromBtn) {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (iOS || typeof req !== 'function' || document.fullscreenEnabled === false) {
    if (iOS) $('#utilInstallBtn').hidden = false;
    if (fromBtn || !prefs().coachSeen) coach(fromBtn);
    return false;
  }
  try { await req.call(el, { navigationUI: 'hide' });
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('any').catch(() => {});
    fsSync(); return true;
  } catch { if (fromBtn) toast('Fullscreen unavailable here', 'warning'); return false; }
}
function firstGesture() { if (gestured) return; gestured = true; ctx(); roomOn(); goFS(false); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('#utilInstallBtn').hidden = false; });
window.addEventListener('appinstalled', () => { deferredPrompt = null; $('#utilInstallBtn').hidden = true; toast('Installed to your home screen', 'success'); });

/* ── particles (sprite bokeh, timed star, visibility pause) ────────────── */
const par = { x: 0, y: 0 };
function bokehSprite() { const o = document.createElement('canvas'); o.width = o.height = 64;
  const x = o.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(253,243,223,.7)'); g.addColorStop(.45, 'rgba(240,201,117,.28)'); g.addColorStop(1, 'rgba(240,201,117,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return o; }
function particles(canvas, count) {
  const noop = { start(){}, stop(){}, fade(){} };
  if (!canvas || RM) return noop;
  const x = canvas.getContext('2d'); if (!x) return noop;
  const sprite = bokehSprite();
  let W = 0, H = 0, raf = 0, on = false, starT = 0, star = null;
  const flies = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(),
    r: .8 + Math.random() * 1.5, vx: (Math.random() - .5) * .00025, vy: -.0002 - Math.random() * .0003, tw: Math.random() * 6.28 }));
  const motes = LOW ? [] : Array.from({ length: 9 }, (_, i) => ({ x: Math.random(), y: Math.random(),
    s: 26 + (i % 3) * 18, d: .06 + (i % 3) * .08, vx: (Math.random() - .5) * .00018,
    vy: -.0001 - Math.random() * .00015, a: .14 + (i % 3) * .06 }));
  function size() { const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function nextStar() { clearTimeout(starT); starT = setTimeout(() => { if (!on) return;
    const a = .48 + Math.random() * .35, sp = 8 + Math.random() * 5;
    star = { x: Math.random() * W * .65, y: Math.random() * H * .35, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 };
    nextStar(); }, 6000 + Math.random() * 6000); }
  function tick() { if (!on) return; x.clearRect(0, 0, W, H);
    x.fillStyle = '#f0c975';
    for (const f of flies) { f.x = (f.x + f.vx + 1) % 1; f.y = (f.y + f.vy + 1) % 1; f.tw += .03;
      x.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(f.tw));
      x.beginPath(); x.arc(f.x * W, f.y * H, f.r, 0, 6.2832); x.fill(); }
    for (const m of motes) { m.x = (m.x + m.vx + 1) % 1; m.y = (m.y + m.vy + 1) % 1; x.globalAlpha = m.a;
      x.drawImage(sprite, m.x * W + par.x * m.d - m.s / 2, m.y * H + par.y * m.d - m.s / 2, m.s, m.s); }
    if (star) { x.globalAlpha = Math.max(0, star.life); x.strokeStyle = '#fdf3df'; x.lineWidth = 1.8; x.lineCap = 'round';
      x.beginPath(); x.moveTo(star.x, star.y); x.lineTo(star.x - star.vx * 6, star.y - star.vy * 6); x.stroke();
      star.x += star.vx; star.y += star.vy; star.life -= .022; if (star.life <= 0) star = null; }
    x.globalAlpha = 1; raf = requestAnimationFrame(tick); }
  return {
    start() { if (on) return; on = true; size(); addEventListener('resize', size); nextStar(); raf = requestAnimationFrame(tick); },
    stop() { on = false; cancelAnimationFrame(raf); clearTimeout(starT); removeEventListener('resize', size); x.clearRect(0, 0, W, H); },
    fade() { canvas.classList.add('fading'); setTimeout(() => { this.stop(); canvas.classList.remove('fading'); }, 620); }
  };
}

/* ── B8 · constellation owns its OWN canvas and survives screen changes ── */
const GLYPHS = { S:[[4,0],[1,0],[1,2],[4,2],[4,4],[1,4]], R:[[0,4],[0,0],[3,0],[3,2],[0,2],[1,2],[3,4]],
  U:[[0,0],[0,3],[1,4],[3,4],[4,3],[4,0]], T:[[0,0],[4,0],[2,0],[2,4]], I:[[1,0],[3,0],[2,0],[2,4],[1,4],[3,4]] };
const constellation = (() => {
  const cv = $('#constellationSky'); const noop = { start(){}, fade(){}, pause(){}, resume(){} };
  if (!cv) return noop; const x = cv.getContext('2d'); if (!x) return noop;
  let W = 0, H = 0, raf = 0, on = false, prog = 0, last = 0, paths = [];
  function size() { const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const name = 'SRUTI', cell = Math.min((W * .78) / (name.length * 5 + (name.length - 1) * 1.6), H * .055);
    const x0 = W * .5 - (name.length * 5 + (name.length - 1) * 1.6) * cell / 2, y0 = H * .14;
    paths = [...name].map((ch, i) => GLYPHS[ch].map(p => [x0 + (i * 6.6 + p[0]) * cell, y0 + p[1] * cell])); }
  function draw() { const total = paths.reduce((n, L) => n + L.length, 0);
    let show = Math.floor(prog * total); x.clearRect(0, 0, W, H);
    for (const L of paths) { const n = Math.min(L.length, Math.max(0, show)); show -= n;
      if (n > 1) { x.strokeStyle = 'rgba(240,201,117,.6)'; x.lineWidth = 1.5; x.beginPath();
        L.slice(0, n).forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
      for (let i = 0; i < n; i++) { const tw = .5 + .5 * Math.sin(performance.now() / 300 + i * 1.7);
        x.fillStyle = `rgba(253,243,223,${(.6 + .35 * tw).toFixed(3)})`;
        x.beginPath(); x.arc(L[i][0], L[i][1], 1.8 + tw * 1.4, 0, 6.2832); x.fill(); } } }
  function tick(now) { if (!on) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
    prog = Math.min(1, prog + dt / 2.5); draw(); raf = requestAnimationFrame(tick); }
  return {
    start() { if (on) return; cv.classList.remove('fading'); on = true; prog = RM ? 1 : 0; size();
      addEventListener('resize', size); last = performance.now();
      if (RM) { draw(); on = false; removeEventListener('resize', size); return; }
      raf = requestAnimationFrame(tick); },
    pause() { if (!on) return; cancelAnimationFrame(raf); },
    resume() { if (!on) return; last = performance.now(); raf = requestAnimationFrame(tick); },
    fade() { cv.classList.add('fading'); setTimeout(() => { on = false; cancelAnimationFrame(raf);
      removeEventListener('resize', size); x.clearRect(0, 0, W, H); cv.classList.remove('fading'); }, 620); }
  };
})();

/* ── router (H5 transition lock, focus, persistence) ───────────────────── */
const SCREENS = ['screenIntro','screenGate','screenHeadphones','screenFeature','screenTbc','screenChapterOne'];
const HEADing = { screenIntro:'#introTitle', screenGate:'#gateHeading', screenHeadphones:'#headphonesHeading',
  screenFeature:'#featureHeading', screenTbc:'#tbcHeading', screenChapterOne:'#chapterOneHeading' };
let active = 'screenIntro', introT = 0, introCtl = null, gateCtl = null, gateTimers = () => {}, layout = null;
let transitioning = false, transT = [];

function show(id, opts = {}) {
  if (!SCREENS.includes(id)) id = 'screenGate';
  active = id;
  SCREENS.forEach(s => { const el = $('#' + s); if (el) el.classList.toggle('active', s === id); });
  $('#utilResetBtn').hidden = id !== 'screenGate';
  if (id !== 'screenGate') { gateTimers(); document.body.classList.remove('keypad-open');
    $('#keypadBackdrop').classList.remove('on'); $('#gateKeypad').classList.remove('open'); $('#gateCard').classList.remove('docked'); }
  if (id === 'screenGate') { gateCtl && gateCtl.start(); layout && layout.clamp(); layout && layout.firstHint(); }
  else if (id !== 'screenIntro') gateCtl && gateCtl.stop();
  if (id === 'screenTbc') constellation.fade();
  if (id === 'screenFeature') feature();
  if (opts.persist !== false && id !== 'screenIntro') saveJ({ screen: id });
  if (opts.focus !== false) { const h = $(HEADing[id]); h && h.focus({ preventScroll: true }); }
  syncStack();
}
function feature() {
  const st = $('#featureStage'); if (!st) return; st.innerHTML = '';
  const poster = () => { st.innerHTML = '<div class="poster-state"><strong>The Accidental Spark</strong>' +
    '<p>The feature short is arriving soon. Continue whenever you are ready.</p></div>'; };
  if (!CFG.MOVIE_SRC) { poster(); return; }
  const v = document.createElement('video');
  v.src = CFG.MOVIE_SRC; v.controls = true; v.playsInline = true; v.preload = 'metadata';
  if (CFG.MOVIE_POSTER) v.poster = CFG.MOVIE_POSTER;
  v.addEventListener('error', poster);           /* H13 · never a broken player */
  st.appendChild(v);
}
function go(id) {
  if (transitioning) return;                    /* H5 · lock */
  transitioning = true;
  document.querySelectorAll('.story-actions button').forEach(b => b.disabled = true);
  clatter();
  const burn = $('#filmBurn');
  if (!RM && burn) { burn.classList.remove('on'); void burn.offsetWidth; burn.classList.add('on'); }
  transT.forEach(clearTimeout); transT = [];
  transT.push(setTimeout(() => show(id), RM ? 0 : 210));
  transT.push(setTimeout(() => { burn && burn.classList.remove('on');
    document.querySelectorAll('.story-actions button').forEach(b => b.disabled = false);
    transitioning = false; }, RM ? 30 : 760));
}

/* ── verifier (B5 full name union + self-check) ────────────────────────── */
const NAMES = ['rasmalai','mithimalai','mithi malai','madam jii','madam ji','madamji','sruti madam',
  'sruti','sanskruti','sanskriti','sruti sanskruti','sruti sanskriti','shraddha','payal','gelu',
  'pyari magu','pyarimagu','baby panda','babypanda','panda','pandu','cutiepie','cutie pie',
  'honey bunny','honeybunny','baby','cutie','dummy'];
const RIDDLES = [
  'Riddle I: No exam hall ever printed me, yet one quiet voice stretches my vowels whenever you blush.',
  'Riddle II: Sweeter than saffron milk, softer than a monochrome bamboo-lover, or a royal title spoken with endless patience.',
  'Riddle III: An ordinary evening that rewrote two worlds with a single accidental tap — recall that day in digits, or your sweetest nickname.'
];
const TEASES = ['Not quite — think with your heart, Madam Jii.',
  'Almost. Tap Riddle if you want a poetic clue.',
  'The vault stays sealed for now — whisper the name only you answer to.'];
const fold = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
function lev(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i; for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    dp[i][j] = Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1, dp[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return dp[m][n]; }
function dateOk(raw) {
  const s = String(raw || '').toLowerCase().replace(/(\d+)(?:st|nd|rd|th)\b/g, '$1').replace(/[^a-z0-9]/g, '');
  return /^(?:24(?:0?8|aug(?:ust)?)|(?:0?8|aug(?:ust)?)24)(?:2025|25)?$/.test(s)
      || /^(?:2025|25)(?:24(?:0?8|aug(?:ust)?)|(?:0?8|aug(?:ust)?)24)$/.test(s);
}
const FOLDED = NAMES.map(fold);
function accepted(raw) {
  const clean = String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length < 3) return false;
  if (dateOk(raw)) return true;
  const t = fold(raw);
  return FOLDED.some(c => t === c || (c.length >= 4 && t.includes(c)) ||
    (c.length >= 4 && lev(t, c) <= (c.length >= 7 ? 2 : 1)));
}
/* B5 self-check — warns loudly if her real name ever stops working */
['sanskruti','sanskriti','sruti sanskruti','panduuuu','babyyyyy pandaaaa','24082025','24 aug','aug 24']
  .forEach(v => { if (!accepted(v)) console.warn('[SAS] passphrase regression:', v); });

/* ── layout (rAF batched, hard clamp, landscape dock, hint) ────────────── */
function initLayout() {
  const wrap = $('#cardWrap'), card = $('#gateCard'), bar = $('#gateDragBar'), corner = $('#resizeHandleSE'), chip = $('#resizeHintChip');
  if (!wrap || !bar) return { clamp(){}, reset(){}, firstHint(){} };
  let ox = 0, oy = 0, cw = null, ch = null, raf = 0, rraf = 0, hinted = false;
  let ltx = '', lty = '', lmh = '', lcomp = null;
  function clamp() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const vv = window.visualViewport;
      const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
      const docked = document.body.classList.contains('keypad-open') && matchMedia('(orientation:landscape) and (max-height:540px)').matches;
      card.classList.toggle('docked', docked);
      const maxW = docked ? Math.min(vw - 16, 780) : Math.min(vw - 12, 440);
      const mh = Math.max(220, Math.floor(vh - 82)) + 'px';
      if (cw !== null) wrap.style.width = Math.max(280, Math.min(maxW, cw)) + 'px';
      if (ch !== null) wrap.style.height = Math.max(220, Math.min(vh - 82, ch)) + 'px';
      const w = wrap.offsetWidth, h = wrap.offsetHeight, bh = bar.offsetHeight || 44;
      /* C6 · the drag bar can never leave the visual viewport */
      const mx = Math.max(0, (vw - w) / 2 - 4);
      const minY = -Math.max(0, (vh - h) / 2 - 8);
      const maxY = Math.max(minY, (vh - h) / 2 + (h - bh - 8));
      ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(minY, Math.min(maxY, oy));
      const tx = Math.round(ox) + 'px', ty = Math.round(oy) + 'px', comp = vh < 560;
      if (comp !== lcomp) { wrap.classList.toggle('compact', comp); lcomp = comp; }
      if (mh !== lmh) { wrap.style.maxHeight = mh; lmh = mh; }
      if (tx !== ltx) { wrap.style.setProperty('--tx', tx); ltx = tx; }
      if (ty !== lty) { wrap.style.setProperty('--ty', ty); lty = ty; }
      par.x = -ox * .45; par.y = -oy * .45;
      syncStack();
    });
  }
  function reset() { ox = oy = 0; cw = ch = null; wrap.style.width = ''; wrap.style.height = ''; clamp(); toast('Card layout reset'); }
  if (window.visualViewport) visualViewport.addEventListener('resize', clamp);
  addEventListener('resize', clamp);
  card.addEventListener('pointermove', e => {
    if (rraf || RM) return; const cx = e.clientX, cy = e.clientY;
    rraf = requestAnimationFrame(() => { rraf = 0; const r = card.getBoundingClientRect();
      wrap.style.setProperty('--mx', (cx - r.left).toFixed(1) + 'px');
      wrap.style.setProperty('--my', (cy - r.top).toFixed(1) + 'px'); });
  });
  let lastTap = 0;
  bar.addEventListener('pointerdown', e => {
    const now = Date.now();
    if (now - lastTap < 300) { lastTap = 0; reset(); return; }
    lastTap = now; e.preventDefault(); bar.setPointerCapture(e.pointerId);
    wrap.classList.add('dragging');
    const sx = e.clientX, sy = e.clientY, bx = ox, by = oy;
    const mv = ev => { ox = bx + ev.clientX - sx; oy = by + ev.clientY - sy; clamp(); };
    const up = ev => { wrap.classList.remove('dragging');
      try { bar.releasePointerCapture(ev.pointerId); } catch {}
      bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
    bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
  bar.addEventListener('keydown', e => {
    if (!e.shiftKey || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault(); const r = wrap.getBoundingClientRect();
    cw = cw ?? r.width; ch = ch ?? r.height;
    if (e.key === 'ArrowRight') cw += 24; if (e.key === 'ArrowLeft') cw -= 24;
    if (e.key === 'ArrowDown') ch += 24; if (e.key === 'ArrowUp') ch -= 24;
    clamp();
  });
  corner && corner.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); corner.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY, r = wrap.getBoundingClientRect();
    if (chip) chip.hidden = true; saveP({ resizeSeen: true });
    const mv = ev => { cw = r.width + ev.clientX - sx; ch = r.height + ev.clientY - sy; clamp(); };
    const up = ev => { try { corner.releasePointerCapture(ev.pointerId); } catch {}
      corner.removeEventListener('pointermove', mv); corner.removeEventListener('pointerup', up); corner.removeEventListener('pointercancel', up); };
    corner.addEventListener('pointermove', mv); corner.addEventListener('pointerup', up); corner.addEventListener('pointercancel', up);
  });
  clamp();
  return { clamp, reset, firstHint() {           /* H11 · timed from gate activation */
    if (hinted || prefs().resizeSeen || !chip) return; hinted = true;
    chip.hidden = false; setTimeout(() => { chip.hidden = true; }, 4500); } };
}

/* ── gate ──────────────────────────────────────────────────────────────── */
function initGate() {
  const inp = $('#gateInput'), shell = $('#gateMagicShell'), vis = $('#gateVisualText'), eye = $('#gateEyeBtn'),
    kp = $('#gateKeypad'), kpBtn = $('#gateKeypadToggle'), bd = $('#keypadBackdrop'), sysBtn = $('#sysKeyboardBtn'),
    unlock = $('#gateUnlockBtn'), rBtn = $('#gateRiddleBtn'), chip = $('#riddleChip'), hintEl = $('#gateHint'),
    stat = $('#gateStatus'), row = $('.automask'), lbl = $('#autoMaskLabel'), barI = $('#autoMaskBar'),
    wrap = $('#cardWrap'), card = $('#gateCard');
  let pass = '', revealed = false, peeking = false, unlocking = false, sysMode = false;
  let hints = 0, tease = 0, fails = 0, coolUntil = 0, peekT = 0, remaskAt = 0, remaskRaf = 0, coolRaf = 0;
  let dots = [];
  const PLACEHOLDER = 'Whisper the secret key…';

  const state = (s, t, p = 0) => { if (row) row.dataset.state = s; if (lbl) lbl.textContent = t; if (barI) barI.style.width = p + '%'; };

  /* H3 · keyed diff — reuse nodes so old dots never re-animate */
  function render() {
    eye && eye.setAttribute('aria-pressed', revealed);
    if (!pass) { vis.textContent = PLACEHOLDER; vis.classList.add('is-placeholder'); dots = []; return; }
    vis.classList.remove('is-placeholder');
    if (revealed) { vis.textContent = pass; dots = []; return; }
    if (vis.firstChild && vis.firstChild.nodeType === 3) { vis.textContent = ''; dots = []; }
    while (dots.length > pass.length) dots.pop().remove();
    for (let i = 0; i < pass.length; i++) {
      const peek = peeking && i === pass.length - 1;
      let n = dots[i];
      if (!n) { n = document.createElement('span'); n.className = 'ink-dot'; vis.appendChild(n); dots[i] = n; }
      const ch = peek ? pass[i] : '•';
      if (n.textContent !== ch) n.textContent = ch;
      n.classList.toggle('peek', peek);
    }
  }
  function clearTimers() { clearTimeout(peekT); peekT = 0; cancelAnimationFrame(remaskRaf); remaskRaf = 0; }
  function remask() {
    clearTimeout(peekT); peeking = false; remaskAt = performance.now() + REMASK_MS;
    const step = now => {
      if (!revealed || active !== 'screenGate') return;
      const left = Math.max(0, remaskAt - now);
      state('revealed', `Auto-masking in ${(left / 1000).toFixed(1)}s`, left / REMASK_MS * 100);
      if (left <= 0) { revealed = false; render(); state('idle', pass ? 'Passphrase masked' : 'Vault sealed · ready'); return; }
      remaskRaf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(remaskRaf); remaskRaf = requestAnimationFrame(step);
  }
  /* H4 · leaving the gate fully re-renders and resets the row */
  gateTimers = () => { clearTimers(); peeking = false; revealed = false; render();
    state('idle', pass ? 'Passphrase masked' : 'Vault sealed · ready'); };

  function keypad(open) {
    kp.classList.toggle('open', open); shell.classList.toggle('typing', open);
    bd.classList.toggle('on', open); document.body.classList.toggle('keypad-open', open);
    kpBtn.setAttribute('aria-expanded', open); kp.setAttribute('aria-hidden', !open);
    layout && layout.clamp(); syncStack();
  }
  function sys(on) {
    sysMode = on; sysBtn.setAttribute('aria-pressed', on);
    if (on) { keypad(false); inp.removeAttribute('readonly'); inp.setAttribute('inputmode', 'text'); inp.focus(); }
    else { inp.setAttribute('readonly', ''); inp.setAttribute('inputmode', 'none'); inp.blur(); }
  }
  function apply(next, added) {
    const v = String(next || '').toLowerCase().slice(0, MAXLEN);   /* C2 cap */
    pass = v;
    if (inp.value !== v) {                                        /* C3 caret */
      const s = inp.selectionStart ?? v.length, e = inp.selectionEnd ?? v.length;
      inp.value = v; try { inp.setSelectionRange(Math.min(s, v.length), Math.min(e, v.length)); } catch {}
    }
    shell.classList.remove('bad', 'ok'); stat.textContent = ''; stat.classList.remove('ok');
    if (revealed) remask();
    else if (added && v.length) {
      peeking = true; clearTimeout(peekT); state('typing', 'Peeking newest character…', 100);
      peekT = setTimeout(() => { peeking = false; render(); state('idle', 'Passphrase masked'); }, PEEK_MS);
    } else { clearTimeout(peekT); peeking = false; state('idle', v ? 'Passphrase masked' : 'Vault sealed · ready'); }
    render();
  }
  /* soft cooldown — never a hard lockout */
  function cooldown() {
    if (fails < 3) return;
    coolUntil = performance.now() + Math.min(5000, (fails - 2) * 1500);
    unlock.disabled = true;
    const step = now => {
      const left = Math.max(0, coolUntil - now);
      if (left <= 0) { unlock.disabled = false; stat.textContent = ''; return; }
      stat.textContent = `Breathe… ${(left / 1000).toFixed(1)}s`;
      coolRaf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(coolRaf); coolRaf = requestAnimationFrame(step);
  }
  function tryUnlock() {
    if (unlocking || performance.now() < coolUntil) return;
    firstGesture();
    if (accepted(pass)) {
      unlocking = true; clearTimers(); peeking = false; unlock.disabled = true;
      shell.classList.add('ok'); stat.textContent = 'Vault unlocked.'; stat.classList.add('ok');
      state('locked', 'Vault unlocked', 100);
      buzz([18, 36, 26]); symphony(); saveJ({ verified: true, screen: 'screenHeadphones' });
      wrap.classList.add('unlocked');
      const iris = $('#unlockIris'), flare = $('#lensFlare');
      if (!RM && iris) { const r = wrap.getBoundingClientRect();
        iris.style.left = (r.left + r.width / 2) + 'px'; iris.style.top = (r.top + r.height / 2) + 'px';
        iris.classList.remove('on'); void iris.offsetWidth; iris.classList.add('on'); }
      if (!RM && flare) { flare.classList.remove('on'); void flare.offsetWidth; flare.classList.add('on'); }
      constellation.start();
      toast('Welcome inside, Madam Jii.', 'success', 2400);
      setTimeout(() => { gateCtl && gateCtl.fade(); go('screenHeadphones'); }, RM ? 60 : 620);
      return;
    }
    fails++; buzz([50, 30, 50, 30, 100]); clunk(); shell.classList.add('bad');
    wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');
    const m = TEASES[tease++ % TEASES.length];
    stat.textContent = m; toast(m, 'danger', 2400); cooldown();
  }
  wrap.addEventListener('animationend', e => { if (e.animationName === 'shake') wrap.classList.remove('shake'); });

  function press(btn) {
    if (!btn) return; firstGesture(); thock(+(btn.dataset.row || 1)); buzz(8);
    btn.classList.remove('halo'); void btn.offsetWidth; btn.classList.add('halo');
    setTimeout(() => btn.classList.remove('halo'), 320);
    const a = btn.dataset.action, k = btn.dataset.key;
    if (a === 'enter') return tryUnlock();
    if (a === 'back') apply(pass.slice(0, -1), false);
    else if (a === 'clear') apply('', false);
    else if (k !== undefined) apply(pass + k, true);
  }
  shell.addEventListener('click', e => { if (e.target.closest('#gateEyeBtn')) return;
    firstGesture(); sysMode ? inp.focus() : keypad(true); });
  inp.addEventListener('focus', () => shell.classList.add('focused'));
  inp.addEventListener('blur', () => shell.classList.remove('focused'));
  inp.addEventListener('input', () => apply(inp.value, inp.value.length > pass.length));
  inp.addEventListener('change', () => apply(inp.value, false));
  eye.addEventListener('click', e => { e.stopPropagation(); firstGesture(); thock(0);
    revealed = !revealed; if (revealed) remask(); else { clearTimers(); state('idle', pass ? 'Passphrase masked' : 'Vault sealed · ready'); } render(); });
  sysBtn.addEventListener('click', () => { firstGesture(); sys(!sysMode); });
  kpBtn.addEventListener('click', () => { firstGesture(); const open = !kp.classList.contains('open');
    if (open && sysMode) sys(false); keypad(open); });
  bd.addEventListener('click', () => keypad(false));
  kp.addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b); });
  kp.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return;
    const b = e.target.closest('button'); if (!b) return; e.preventDefault();
    b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 100); press(b); });
  unlock.addEventListener('click', tryUnlock);
  rBtn.addEventListener('click', () => { firstGesture(); thock(2);
    const i = hints % RIDDLES.length; hints++;
    chip.hidden = false; chip.textContent = `Riddle ${i + 1}/${RIDDLES.length}`; hintEl.textContent = RIDDLES[i]; });

  /* B9 · trap spans rail + active screen, and includes the input */
  document.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      const pool = [...document.querySelectorAll('.utility-rail button, #' + active + ' button, #' + active + ' input, #' + active + ' [tabindex="0"]')]
        .filter(el => !el.disabled && !el.hidden && el.offsetParent !== null);
      if (pool.length) {
        const first = pool[0], last = pool[pool.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); return; }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); return; }
      }
    }
    if (active !== 'screenGate') return;
    if (e.target.closest && e.target.closest('.utility-rail')) return;
    if (sysMode && document.activeElement === inp) { if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.activeElement && document.activeElement.closest('#gateKeypad') && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'Backspace') { e.preventDefault(); thock(3); apply(pass.slice(0, -1), false); }
    else if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); }
    else if (e.key.length === 1 && /^[a-zA-Z0-9 .\-/]$/.test(e.key)) {
      e.preventDefault(); firstGesture(); thock(1); apply(pass + e.key, true);
    }
  });
  document.addEventListener('paste', e => {
    if (active !== 'screenGate') return;
    const t = (e.clipboardData || window.clipboardData).getData('text'); if (!t) return;
    e.preventDefault(); apply(pass + t, true);
  });
  window.addEventListener('sas:reset', () => {
    unlocking = false; fails = 0; hints = 0; tease = 0; coolUntil = 0;
    cancelAnimationFrame(coolRaf); unlock.disabled = false;
    wrap.classList.remove('unlocked'); apply('', false); keypad(false);
    chip.hidden = true; hintEl.textContent = ''; layout && layout.reset();
  });
  render();
}

/* ── rail, navigation, boot ────────────────────────────────────────────── */
function rail() {
  const m = $('#utilMuteBtn'), f = $('#utilFsBtn'), i = $('#utilInstallBtn'), r = $('#utilResetBtn');
  const paint = () => { m.setAttribute('aria-pressed', muted); m.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); };
  paint();
  m.addEventListener('click', () => { muted = !muted; saveP({ muted }); paint();
    if (muted) roomOff(); else { ctx(); roomOn(); } toast(muted ? 'Sound muted' : 'Sound enabled'); });
  f.addEventListener('click', async () => { firstGesture();
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const ex = document.exitFullscreen || document.webkitExitFullscreen; try { await ex.call(document); } catch {}
    } else await goFS(true); });
  document.addEventListener('fullscreenchange', fsSync);
  document.addEventListener('webkitfullscreenchange', fsSync);
  if (iOS) i.hidden = false;
  i.addEventListener('click', async () => {
    if (deferredPrompt) { deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch {}
      deferredPrompt = null; i.hidden = true; return; }
    coach(true);
  });
  $('#dismissCoachBtn').addEventListener('click', () => { $('#iosCoachMark').hidden = true; saveP({ coachSeen: true }); syncStack(); });
  r.addEventListener('click', () => layout && layout.reset());
}
function nav() {
  $('#toFeatureBtn').addEventListener('click', () => go('screenFeature'));
  $('#toTbcBtn').addEventListener('click', () => go('screenTbc'));
  $('#toChapterOneBtn').addEventListener('click', () => go('screenChapterOne'));
  document.querySelectorAll('.js-restart').forEach(b => b.addEventListener('click', () => {
    clearJ(); $('#resumeBanner').hidden = true; window.dispatchEvent(new CustomEvent('sas:reset')); go('screenGate'); }));
  $('#resumeBtn').addEventListener('click', () => { const j = journey();
    $('#resumeBanner').hidden = true; go(j.screen && j.screen !== 'screenGate' ? j.screen : 'screenHeadphones'); });
  $('#startOverBtn').addEventListener('click', () => { clearJ(); $('#resumeBanner').hidden = true;
    window.dispatchEvent(new CustomEvent('sas:reset')); toast('Journey cleared'); });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { introCtl && introCtl.stop(); gateCtl && gateCtl.stop(); constellation.pause(); }
  else { if (active === 'screenIntro') introCtl && introCtl.start();
         if (active === 'screenGate') gateCtl && gateCtl.start(); constellation.resume(); }
});
/* B3 · service worker + update toast */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller)
          toast('A new chapter is available.', '', 9000, { label: 'Refresh',
            fn: () => { nw.postMessage({ type: 'SKIP_WAITING' }); location.reload(); } });
      });
    });
  }).catch(() => {});
}
document.addEventListener('DOMContentLoaded', () => {
  introCtl = particles($('#introCanvas'), 70);
  gateCtl = particles($('#gateSky'), 65);
  layout = initLayout(); rail(); initGate(); nav();
  const j = journey();
  if (j.verified && j.screen && j.screen !== 'screenIntro') {
    if (j.screen === 'screenGate') { $('#resumeBanner').hidden = false; show('screenGate', { persist: false }); }
    else { $('#resumeBanner').hidden = false; show(j.screen, { persist: false, focus: false }); }
    return;
  }
  introCtl.start();
  const finish = () => { if (active !== 'screenIntro') return; clearTimeout(introT); introCtl.stop(); go('screenGate'); };
  $('#screenIntro').addEventListener('click', () => { firstGesture(); bass(); finish(); });
  introT = setTimeout(finish, 4000);
});
})();
