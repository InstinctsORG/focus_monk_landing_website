// Focus Monk website. Plain script, nothing loaded from outside, no tracking.
'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(done => setTimeout(done, ms));

/* Top bar: floating pill once scrolled, a highlight that glides to the part being read. */
const top_ = $('.top'), links = $('#links'), glide = $('.glide'), menu = $('.menu');
const targets = $$('a', links).map(a => ({ a, section: $(a.getAttribute('href')) }));
function paintBar() {
  top_.classList.toggle('scrolled', scrollY > 20);
  const line = innerHeight * .4;
  let current = null;
  // The last match wins: Focus Guard sits inside Features.
  for (const t of targets) {
    const box = t.section.getBoundingClientRect();
    if (box.top <= line && box.bottom > line) current = t;
  }
  for (const t of targets) {
    t.a.classList.toggle('active', t === current);
    if (t === current) t.a.setAttribute('aria-current', 'location'); else t.a.removeAttribute('aria-current');
  }
  glide.classList.toggle('on', !!current);
  if (current) {
    glide.style.width = current.a.offsetWidth + 'px';
    glide.style.transform = `translateX(${current.a.offsetLeft}px)`;
  }
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; paintBar(); });
}, { passive: true });
addEventListener('resize', paintBar);
$('.bar').addEventListener('transitionend', paintBar);
paintBar();

function setMenu(open) {
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* Things appear as they are reached. */
const seer = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('seen'); seer.unobserve(e.target); }
}), { threshold: .2 });
$$('.reveal').forEach(el => seer.observe(el));

/* Hero: the thoughts fly to Monk one by one and come out as a calm day. */
const stage = $('#stage'), say = $('#say'), line = $('#monk-line');
const thoughts = $$('.thought', stage), rows = $$('.calm li', stage), eagle = $('.ring img', stage);
let started = false, busy = false, sorted = false;

function reset() {
  sorted = false;
  stage.classList.remove('sorted');
  thoughts.forEach(t => t.classList.remove('gone'));
  rows.forEach(r => r.classList.remove('in'));
  line.textContent = 'That’s a lot to hold in your head.';
  $('span', say).textContent = 'Hey Monk';
}

function fly(thought) {
  const from = thought.getBoundingClientRect(), to = eagle.getBoundingClientRect();
  const ghost = thought.cloneNode(true);
  Object.assign(ghost.style, {
    position: 'fixed', left: from.left + 'px', top: from.top + 'px', width: from.width + 'px',
    margin: 0, zIndex: 40, listStyle: 'none', animation: 'none', pointerEvents: 'none',
    borderColor: '#79cef5', background: '#0d2a33', whiteSpace: 'nowrap'
  });
  ghost.setAttribute('aria-hidden', 'true');
  document.body.append(ghost);
  thought.classList.add('gone');
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  return ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * .55}px, ${dy * .55 - 46}px) scale(.85)`, opacity: 1, offset: .55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.15)`, opacity: 0 }
  ], { duration: 720, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished.finally(() => ghost.remove());
}

async function sort() {
  if (busy) return;
  busy = true; say.disabled = true;
  stage.classList.add('listening');
  line.textContent = 'I’m listening…';
  await wait(700);
  const flights = [];
  for (let i = 0; i < thoughts.length; i++) {
    flights.push(fly(thoughts[i]).then(() => {
      rows[i].classList.add('in');
      eagle.animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 300 });
    }));
    await wait(420);
  }
  await Promise.all(flights);
  stage.classList.remove('listening');
  stage.classList.add('sorted');
  line.textContent = 'Got it. All five are safe with me.';
  $('span', say).textContent = 'Show me again';
  busy = false; say.disabled = false; sorted = true;
}

if (still) {
  line.textContent = 'Say it once. Monk keeps it.';
  say.hidden = true;
} else {
  stage.classList.add('armed');
  say.addEventListener('click', async () => {
    started = true;
    if (sorted) { reset(); await wait(650); }
    sort();
  });
  // Plays by itself once, when the stage is mostly on screen and the page is being looked at.
  const autoPlay = () => {
    if (started) return;
    if (document.hidden) { document.addEventListener('visibilitychange', autoPlay, { once: true }); return; }
    started = true;
    sort();
  };
  const first = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    first.disconnect();
    setTimeout(autoPlay, 2400);
  }, { threshold: .35 });
  first.observe(stage);
}

/* One day with Monk: on wide screens one phone stays put and its screen follows the text. */
const phone = $('#phone'), moments = $$('.moment'), wide = matchMedia('(min-width: 961px)');
const screens = moments.map(m => $('.screen', m));
const sunPath = $('#sun-path'), sun = $('#sun'), dial = $('.dial');
let active = -1, sunAt = 0, sunFrame = 0, breathTimer = 0;

function moveSun(to) {
  cancelAnimationFrame(sunFrame);
  const from = sunAt, start = performance.now(), length = sunPath.getTotalLength();
  const step = now => {
    const k = still ? 1 : Math.min(1, (now - start) / 700);
    sunAt = from + (to - from) * (1 - Math.pow(1 - k, 3));
    const p = sunPath.getPointAtLength(length * sunAt);
    sun.setAttribute('cx', p.x); sun.setAttribute('cy', p.y);
    if (k < 1) sunFrame = requestAnimationFrame(step);
  };
  step(start);
}

function breathe(screen) {
  clearInterval(breathTimer);
  const button = $('[data-breath]', screen);
  if (!button) return;
  let left = 5;
  button.textContent = `Take a slow breath… ${left}`;
  breathTimer = setInterval(() => {
    left -= 1;
    if (left > 0) button.textContent = `Take a slow breath… ${left}`;
    else { button.textContent = 'Open Instagram anyway'; clearInterval(breathTimer); }
  }, 1000);
}

function show(i) {
  if (i === active) return;
  active = i;
  const m = moments[i];
  screens.forEach((s, n) => s.classList.toggle('live', n === i));
  $$('.sky i').forEach(layer => layer.classList.toggle('on', layer.dataset.sky === m.dataset.sky));
  $('#dial-time').textContent = m.dataset.time;
  dial.classList.toggle('night', m.dataset.sky === 'night');
  moveSun(Number(m.dataset.at));
  breathe(screens[i]);
}

const dayWatch = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  const i = moments.indexOf(e.target);
  if (wide.matches) show(i);
}), { rootMargin: '-45% 0px -45% 0px' });
// On narrow screens each moment keeps its own phone; it comes alive when seen.
const phoneWatch = new IntersectionObserver(entries => entries.forEach(e => {
  if (wide.matches) return;
  e.target.classList.toggle('live', e.isIntersecting);
  if (e.isIntersecting) breathe(e.target);
}), { threshold: .45 });

function fitPhone() {
  const box = $('.device-box'), scale = Math.max(.6, Math.min(1, (innerHeight - 200) / 600));
  phone.style.transform = `scale(${scale})`;
  box.style.height = 600 * scale + 'px';
}

function layout() {
  screens.forEach((s, i) => (wide.matches ? phone : moments[i]).append(s));
  screens.forEach(s => s.classList.remove('live'));
  active = -1;
  if (wide.matches) { fitPhone(); show(0); }
}
wide.addEventListener('change', layout);
addEventListener('resize', () => { if (wide.matches) fitPhone(); });
moments.forEach(m => dayWatch.observe(m));
screens.forEach(s => phoneWatch.observe(s));
layout();
