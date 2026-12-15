// Page behaviour: boots the 3D scene, maps scroll position to the camera path,
// drives the camera HUD, reveal/scramble effects, typed text, nav and menu.
import { createScene, KEY_COUNT } from './scene.js';
import { initTerminal } from './terminal.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');

const rtl = root.dir === 'rtl';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

/* ---------- 3D scene ---------- */
let scene = null;
async function boot() {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch { /* fonts optional */ }
  try {
    const test = document.createElement('canvas').getContext('webgl2');
    if (!test) throw new Error('no webgl2');
    scene = createScene($('#scene'), { mobile, reducedMotion: reduced, rtl });
  } catch (e) {
    console.error('3D scene unavailable:', e);
    root.classList.add('no-webgl');
  }
  computeAnchors(); onScroll();
  if (scene) requestAnimationFrame(loop);
  setTimeout(() => root.classList.add('ready'), reduced ? 0 : 650);
}

/* ---------- Scroll → camera path ---------- */
let anchors = [[0, 0], [1, KEY_COUNT - 1]];
function top(el) { return el.getBoundingClientRect().top + window.scrollY; }
function computeAnchors() {
  const vh = window.innerHeight;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const dive = $('#dive');
  const list = [[0, 0], [top(dive), 2], [top(dive) + dive.offsetHeight - vh, 4.25]];
  ['#about', '#experience', '#projects', '#skills', '#credentials', '#contact'].forEach((id, i) => list.push([top($(id)) - vh * 0.3, 5 + i]));
  list.push([max, KEY_COUNT - 1]);
  // keep strictly increasing
  for (let i = 1; i < list.length; i++) list[i][0] = Math.min(Math.max(list[i][0], list[i - 1][0] + 1), Math.max(max, list[i - 1][0] + 1));
  anchors = list;
}
function progressFor(y) {
  for (let i = 1; i < anchors.length; i++) {
    const [y0, u0] = anchors[i - 1], [y1, u1] = anchors[i];
    if (y <= y1) return u0 + (u1 - u0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  }
  return anchors[anchors.length - 1][1];
}

const flash = $('#flash');
const bar = $('#progress');
const diveLines = $$('#dive [data-at]');
function onScroll() {
  const y = window.scrollY;
  const u = progressFor(y);
  if (scene) scene.setProgress(u);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  // dive narration
  const dive = $('#dive');
  const p = (y - top(dive)) / Math.max(1, dive.offsetHeight - window.innerHeight);
  diveLines.forEach((l) => l.classList.toggle('on', p > parseFloat(l.dataset.at)));
  root.classList.toggle('scrolled', y > 40);
  root.classList.toggle('in-dive', p > 0.02 && p < 0.98);
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => { if (scene) scene.resize(); computeAnchors(); onScroll(); });
window.addEventListener('load', () => { computeAnchors(); onScroll(); });
window.addEventListener('pointermove', (e) => { if (scene) scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1)); }, { passive: true });

/* ---------- Render loop + HUD ---------- */
const hudTime = $('#hud-time'), hudZ = $('#hud-z'), hudPct = $('#hud-pct');
const t0 = performance.now();
let running = true, hudT = 0;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });
function loop(now) {
  if (!running) return;
  scene.frame();
  const info = scene.info();
  const cross = scene.crossU;
  flash.style.opacity = Math.max(0, 1 - Math.abs(info.u - cross) / 0.22).toFixed(3);
  if (now - hudT > 100) {
    hudT = now;
    const s = Math.floor((now - t0) / 1000), f = Math.floor(((now - t0) % 1000) / 1000 * 24);
    hudTime.textContent = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
    hudZ.textContent = `${info.x.toFixed(2)} / ${info.y.toFixed(2)} / ${info.z.toFixed(2)}`;
    hudPct.textContent = `${String(Math.round(info.u / (KEY_COUNT - 1) * 100)).padStart(3, '0')}%`;
  }
  requestAnimationFrame(loop);
}

/* ---------- Active section (nav + HUD sector) ---------- */
const hudSector = $('#hud-sector');
const navLinks = $$('[data-nav]');
const ticks = $$('.rail a');
const sectionIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const id = en.target.id;
    hudSector.textContent = en.target.dataset.sector || id.toUpperCase();
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
    ticks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('[data-sector]').forEach((s) => sectionIO.observe(s));

/* ---------- Reveal + heading scramble ---------- */
const GLYPHS = '!<>-_\\/[]{}—=+*^?#01ABCDEF';
function scramble(el) {
  if (reduced || rtl || el.dataset.done) return;
  el.dataset.done = '1';
  const final = el.textContent; const len = final.length; let f = 0;
  el.setAttribute('aria-label', final);
  const total = 26;
  (function step() {
    let out = '';
    for (let i = 0; i < len; i++) {
      const reveal = (f / total) * len * 1.25 - i * 0.25;
      out += final[i] === ' ' || reveal >= 1 ? final[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }
    el.textContent = out;
    if (f++ < total) requestAnimationFrame(step); else { el.textContent = final; el.removeAttribute('aria-label'); }
  })();
}
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    $$('[data-scramble]', en.target).forEach(scramble);
    if (en.target.matches('[data-scramble]')) scramble(en.target);
    revealIO.unobserve(en.target);
  });
}, { rootMargin: '0px 0px -12% 0px' });
$$('[data-reveal]').forEach((el) => revealIO.observe(el));

/* ---------- Hero: rotating typed role ---------- */
const typed = $('#typed');
const roles = typed?.dataset.roles ? typed.dataset.roles.split('|') : ['Cybersecurity Specialist', 'Software Developer', 'Certified SOC Analyst', 'Network Security · SIEM · GRC'];
if (typed) {
  if (reduced) typed.textContent = roles[0];
  else {
    let r = 0, i = 0, del = false;
    (function tick() {
      const word = roles[r];
      i += del ? -1 : 1;
      typed.textContent = word.slice(0, i);
      let wait = del ? 28 : 62;
      if (!del && i === word.length) { del = true; wait = 2200; }
      else if (del && i === 0) { del = false; r = (r + 1) % roles.length; wait = 350; }
      setTimeout(tick, wait);
    })();
  }
}

/* ---------- Boot lines ---------- */
$$('#boot [data-boot]').forEach((l, i) => setTimeout(() => l.classList.add('on'), reduced ? 0 : 90 + i * 110));

/* ---------- Mobile menu ---------- */
const menuBtn = $('#menu-btn');
menuBtn?.addEventListener('click', () => {
  const open = root.classList.toggle('menu-open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
$$('.nav-links a').forEach((a) => a.addEventListener('click', () => { root.classList.remove('menu-open'); menuBtn?.setAttribute('aria-expanded', 'false'); }));

/* ---------- Copy email ---------- */
const toast = $('#toast');
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); toast.textContent = toast.dataset.copied || 'Email copied to clipboard'; }
  catch { toast.textContent = b.dataset.copy; }
  toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200);
}));

/* ---------- Impact numbers: count up when they scroll into view ---------- */
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target, end = parseInt(el.dataset.count, 10);
    countIO.unobserve(el);
    if (reduced) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1200;
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  });
}, { threshold: 0.6 });
$$('[data-count]').forEach((el) => countIO.observe(el));

/* ---------- Case-study dialogs ---------- */
$$('[data-dialog]').forEach((btn) => {
  const dlg = document.getElementById(btn.dataset.dialog);
  if (!dlg) return;
  btn.addEventListener('click', () => { dlg.showModal(); root.classList.add('dialog-open'); });
  dlg.addEventListener('close', () => root.classList.remove('dialog-open'));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', () => dlg.close()));
});

initTerminal();

$('#year').textContent = new Date().getFullYear();
boot();
