/* Stuti Thacker — portfolio
   Lenis smooth scroll + GSAP ScrollTrigger. Without JS, without GSAP, or with reduced
   motion, all content is visible and every link works. */
{
const doc = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const HAS_GSAP = !!(window.gsap && window.ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

if (HAS_GSAP) gsap.registerPlugin(ScrollTrigger);

/* ── SMOOTH SCROLL ─────────────────────────────── */
let lenis = null;
if (HAS_GSAP && !RM && window.Lenis) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const lock = on => { document.body.classList.toggle('is-locked', on); if (lenis) on ? lenis.stop() : lenis.start(); };
const scrollToEl = (el, done) => {
  if (lenis) lenis.scrollTo(el, { duration: 1.4, onComplete: done });
  else { el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); if (done) setTimeout(done, RM ? 0 : 700); }
};

/* In-page links go through Lenis, and move focus for keyboard users */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  const target = id.length > 1 && $(id);
  if (!target) return;
  e.preventDefault();
  closeMenu();
  scrollToEl(target);
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

/* ── HERO: two ways in ─────────────────────────────
   Hover or focus a side and it turns bold while the other fades; the photo leans
   toward it. Until someone interacts, the hero gently alternates on its own. */
const hero = $('.hero');
const choices = $$('.choice', hero);
let idleTimer = null, touched = false;
function pick(side) {
  hero.dataset.side = side;
  choices.forEach(c => c.classList.toggle('on', c.dataset.side === side));
}
choices.forEach(c => {
  const go = () => { touched = true; clearInterval(idleTimer); pick(c.dataset.side); };
  c.addEventListener('mouseenter', go);
  c.addEventListener('focus', go);
});
/* moving the mouse over either half of the hero also chooses that side */
hero.addEventListener('mousemove', e => {
  if (e.target.closest('.hero-pick, .clock')) return;
  touched = true; clearInterval(idleTimer);
  pick(e.clientX < innerWidth / 2 ? 'left' : 'right');
});
pick('left');
if (!RM) idleTimer = setInterval(() => { if (!touched) pick(hero.dataset.side === 'left' ? 'right' : 'left'); }, 3200);

/* Live time in Bengaluru */
const clockEl = $('#clock');
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const tick = () => { clockEl.textContent = 'Bengaluru ' + fmt.format(new Date()).replace(',', ''); };
tick(); setInterval(tick, 15000);

/* "Can't decide?" opens a random project */
$('#pickOne').addEventListener('click', () => {
  const list = $$('.proj');
  const p = list[Math.floor(Math.random() * list.length)];
  list.forEach(o => o !== p && o.classList.contains('open') && $('.proj-head', o).click());
  scrollToEl(p, () => { if (!p.classList.contains('open')) $('.proj-head', p).click(); $('.proj-head', p).focus({ preventScroll: true }); });
});

/* ── INTRO ─────────────────────────────────────── */
const intro = $('#intro');
let introTl = null;
function finishIntro() { if (introTl) introTl.progress(1); else { intro.classList.add('gone'); lock(false); } }
function runIntro() {
  if (doc.classList.contains('no-intro') || !HAS_GSAP) { intro.classList.add('gone'); heroIn(); return; }
  try { sessionStorage.setItem('st-intro', '1'); } catch (e) {}
  lock(true);
  introTl = gsap.timeline({ onComplete: () => { intro.classList.add('gone'); lock(false); } })
    .from('.intro-name', { yPercent: 60, opacity: 0, duration: 0.9, ease: 'expo.out' })
    .fromTo('.intro-name', { fontWeight: 300 }, { fontWeight: 900, duration: 0.8, ease: 'power2.inOut' }, '-=0.5')
    .to(intro, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '+=0.2')
    .add(heroIn, '-=0.5');
}
$('#enterBtn').addEventListener('click', finishIntro);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !intro.classList.contains('gone')) { e.preventDefault(); finishIntro(); }
  if (e.key === 'Escape') closeMenu();
});
function heroIn() {
  if (!HAS_GSAP || RM) return;
  gsap.from('.hero-photo img', { yPercent: 12, opacity: 0, duration: 1.4, ease: 'expo.out' });
  gsap.from('.choice', { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12, delay: 0.15 });
  gsap.from('.clock, .hero-copy, .hero-pick', { opacity: 0, y: 14, duration: 0.8, delay: 0.5, stagger: 0.08 });
}

/* ── SCROLL ANIMATIONS ─────────────────────────── */
function splitLines(el) {
  const parts = el.innerHTML.split(/<br\s*\/?>/i);
  el.innerHTML = parts.map(p => `<span class="line"><span>${p.trim()}</span></span>`).join('');
  return $$('.line > span', el);
}
function splitWords(el) {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  return $$('.w', el);
}
function setupScroll() {
  if (!HAS_GSAP) return;

  /* background tone follows the section in the middle of the screen */
  $$('section[data-tone]').forEach(sec => ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: s => { if (s.isActive) document.body.dataset.tone = sec.dataset.tone; }
  }));
  if (RM) return;

  /* hero: photo sinks and the two choices drift apart as you leave */
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero-photo img', { yPercent: 10, scale: 1.04, ease: 'none', scrollTrigger: st });
  gsap.to('.choice.left', { xPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '60% top' } });
  gsap.to('.choice.right', { xPercent: 18, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '60% top' } });

  $$('[data-words]').forEach(el => {
    gsap.to(splitWords(el), { opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });
  $$('[data-split]').forEach(el => {
    gsap.from(splitLines(el), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.09,
      scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('[data-reveal]').forEach(el => {
    gsap.from(el, { opacity: 0, y: 28, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  ['.skills .skill', '.projects .proj', '.board li'].forEach(sel => {
    const rows = $$(sel); if (!rows.length) return;
    gsap.from(rows, { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out', stagger: 0.07,
      scrollTrigger: { trigger: rows[0].parentElement, start: 'top 80%' } });
  });
  $$('[data-count]').forEach(el => {
    const n = +el.dataset.count, suf = el.dataset.suffix || '', o = { v: 0 };
    gsap.to(o, { v: n, duration: 1.4, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v) + suf),
      scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
}

/* ── PROJECTS ──────────────────────────────────── */
const tpl = $('#shots');
const shotFor = id => tpl.content.querySelector(`[data-id="${id}"]`).cloneNode(true);
$$('.proj').forEach(p => {
  $('.shot-slot', p).appendChild(shotFor(p.dataset.shot));
  const head = $('.proj-head', p);
  head.addEventListener('click', () => {
    const open = !p.classList.contains('open');
    p.classList.toggle('open', open);
    head.setAttribute('aria-expanded', open);
    cursorLabel(open ? 'Close' : 'Open');
    setTimeout(() => HAS_GSAP && ScrollTrigger.refresh(), 650);
  });
});
const preview = $('.preview');
if (FINE) {
  const box = $('.preview-box', preview), shots = {};
  $$('.proj').forEach(p => { const s = shotFor(p.dataset.shot); shots[p.dataset.shot] = s; box.appendChild(s); });
  const moveX = HAS_GSAP && !RM ? gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3' }) : v => (preview.style.left = v + 'px');
  const moveY = HAS_GSAP && !RM ? gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' }) : v => (preview.style.top = v + 'px');
  $$('.proj-head').forEach(h => {
    const id = h.closest('.proj').dataset.shot;
    h.addEventListener('mouseenter', () => { Object.entries(shots).forEach(([k, s]) => s.classList.toggle('on', k === id)); preview.classList.add('on'); });
    h.addEventListener('mouseleave', () => preview.classList.remove('on'));
    h.addEventListener('mousemove', e => {
      const half = preview.offsetWidth / 2 + 24;
      moveX(Math.min(e.clientX + 170, innerWidth - half));
      moveY(clamp(e.clientY, half * 0.75, innerHeight - half * 0.75));
    });
  });
}

/* ── MENU (mobile) ─────────────────────────────── */
const menu = $('#menu'), menuBtn = $('.menu-btn');
function closeMenu() {
  if (!menu.classList.contains('open')) return;
  menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true');
  menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; lock(false);
}
menuBtn.addEventListener('click', () => {
  if (menu.classList.contains('open')) return closeMenu();
  menu.classList.add('open'); menu.setAttribute('aria-hidden', 'false');
  menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.textContent = 'Close'; lock(true);
  $('a', menu).focus();
});

/* ── COPY EMAIL ────────────────────────────────── */
$('#copyMail').addEventListener('click', async e => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText(btn.dataset.email); btn.textContent = 'Copied'; $('#copyStatus').textContent = 'Email copied'; }
  catch (err) { btn.textContent = 'Select the address above to copy'; }
  setTimeout(() => (btn.textContent = 'Copy email'), 2200);
});

/* ── CURSOR + MAGNETIC BUTTONS (mouse only) ────── */
const cursor = $('.cursor');
function cursorLabel(t) { $('.c-ring span', cursor).textContent = t; }
if (FINE && !RM) {
  doc.classList.add('has-cursor');
  const dot = $('.c-dot', cursor), ring = $('.c-ring', cursor);
  let mx = -100, my = -100, rx = -100, ry = -100;
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; ring.style.transform = `translate(${mx}px,${my}px)`; });
  (function loop() {   /* the small dot trails behind the ring */
    rx += (mx - rx) * 0.14; ry += (my - ry) * 0.14;
    dot.style.transform = `translate(${rx + 26}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('mouseover', e => {
    const head = e.target.closest('.proj-head'), link = e.target.closest('a,button');
    cursor.classList.toggle('big', !!head);
    cursor.classList.toggle('link', !!link && !head);
    dot.style.opacity = head ? 0 : 1;
    if (head) cursorLabel(head.closest('.proj').classList.contains('open') ? 'Close' : 'Open');
  });
  if (HAS_GSAP) $$('.magnetic').forEach(el => {
    const label = $('.btn-label', el);
    const xT = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), yT = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    const lx = label && gsap.quickTo(label, 'x', { duration: 0.5, ease: 'power3' }), ly = label && gsap.quickTo(label, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      xT(dx * 0.3); yT(dy * 0.35); if (label) { lx(dx * 0.12); ly(dy * 0.12); }
    });
    el.addEventListener('mouseleave', () => { xT(0); yT(0); if (label) { lx(0); ly(0); } });
  });
}

/* ── NAV: solid once scrolled, tucks away on the way down ── */
const nav = $('.nav');
let lastY = 0;
const onScroll = y => {
  nav.classList.toggle('scrolled', y > 40);
  nav.classList.toggle('hide', !RM && y > lastY && y > innerHeight * 0.8 && !menu.classList.contains('open'));
  lastY = y;
};
if (lenis) lenis.on('scroll', e => onScroll(e.scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
nav.addEventListener('focusin', () => nav.classList.remove('hide'));

/* ── BOOT ──────────────────────────────────────── */
const fontReady = document.fonts
  ? Promise.race([document.fonts.load('900 100px Fraunces').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 2500))])
  : Promise.resolve();
fontReady.then(() => { setupScroll(); runIntro(); });
addEventListener('resize', () => { clearTimeout(window.__rt); window.__rt = setTimeout(() => HAS_GSAP && ScrollTrigger.refresh(), 150); });
}
