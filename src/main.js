import './style.css';
import { Piano } from './audio/piano.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------ nav */

const nav = $('.nav');
const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Highlight the section you're reading
const links = $$('.nav__links a');
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${e.target.id}`)));
    }
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
$$('main section[id]').forEach((s) => spy.observe(s));

$('#menu').addEventListener('click', (e) => {
  if (e.target.closest('a')) e.currentTarget.hidePopover();
});

/* ------------------------------------------------------------ sound */

const piano = new Piano();
const soundBtn = $('.sound');
const storedSound = localStorage.getItem('ams-sound');
piano.setEnabled(storedSound !== 'off');
soundBtn.setAttribute('aria-pressed', String(piano.enabled));

soundBtn.addEventListener('click', () => {
  piano.unlock();
  piano.setEnabled(!piano.enabled);
  soundBtn.setAttribute('aria-pressed', String(piano.enabled));
  localStorage.setItem('ams-sound', piano.enabled ? 'on' : 'off');
});

/* ------------------------------------------------------------ 3D stage */

let stage = null;
const hint = $('.hero__hint');
const hintText = $('.hint__text');
let notesPlayed = 0;

function onKeyDown(midi, velocity) {
  piano.unlock();
  piano.noteOn(midi, velocity);
  notesPlayed++;
  if (notesPlayed === 4 && !matchMedia('(hover: none)').matches) {
    hintText.innerHTML = 'Nice. <kbd>Z</kbd> <kbd>X</kbd> shift the octave';
  }
  if (notesPlayed === 24) hint.classList.add('is-hidden');
}
function onKeyUp(midi) {
  piano.noteOff(midi);
}

async function startStage() {
  try {
    await document.fonts.load('500 58px "Fraunces Variable"').catch(() => {});
    const { Stage } = await import('./stage/Stage.js');
    stage = await new Stage($('#stage'), { reducedMotion, onKeyDown, onKeyUp }).init();
    document.documentElement.classList.add('stage-ready');
    if (import.meta.env.DEV) window.__stage = stage;
    document.documentElement.dataset.renderer = stage.backend;
    console.info(`[Atkins] three.js stage running on ${stage.backend}`);
  } catch (err) {
    console.warn('[Atkins] 3D stage unavailable, using static background.', err);
    document.documentElement.classList.add('no-stage');
  }
}
startStage();

/* ------------------------------------------------------------ computer keyboard */

// Home row = white keys, row above = black keys (like most DAWs)
const KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17 };
let octave = 60;
const down = new Map();

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (!stage) return;
  const key = e.key.toLowerCase();
  if (key === 'z' || key === 'x') {
    octave = Math.max(36, Math.min(84, octave + (key === 'z' ? -12 : 12)));
    return;
  }
  if (!(key in KEYMAP) || down.has(e.code)) return;
  const midi = octave + KEYMAP[key];
  if (!stage.hasKey(midi)) return;
  down.set(e.code, midi);
  stage.press(midi, 0.8);
});
addEventListener('keyup', (e) => {
  const midi = down.get(e.code);
  if (midi == null) return;
  down.delete(e.code);
  stage?.release(midi);
});

/* ------------------------------------------------------------ lesson cards */

if (!reducedMotion && matchMedia('(hover: hover)').matches) {
  for (const card of $$('.lesson')) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
      card.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
      card.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }
}

/* ------------------------------------------------------------ faculty filter */

const chips = $$('.chip');
const people = $$('.person');

function filterFaculty(id, animate = true) {
  const apply = () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === id)));
    people.forEach((p) => (p.hidden = id !== 'all' && !p.dataset.teaches.split(' ').includes(id)));
  };
  if (animate && document.startViewTransition && !reducedMotion) document.startViewTransition(apply);
  else apply();
}
chips.forEach((c) => c.addEventListener('click', () => filterFaculty(c.dataset.filter)));

// Lesson cards jump to the faculty list, pre-filtered
$$('.lesson').forEach((card) =>
  card.addEventListener('click', () => filterFaculty(card.dataset.filter, false))
);

/* ------------------------------------------------------------ booking form */

const form = $('#book');
const note = $('.form__note');
const instrument = $('#f-instrument');

$$('[data-instrument]').forEach((a) =>
  a.addEventListener('click', () => {
    const opt = [...instrument.options].find((o) => o.text === a.dataset.instrument);
    if (opt) instrument.value = opt.value;
  })
);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const missing = ['name', 'email'].filter((k) => !String(data[k] || '').trim());
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || '');
  $$('.field', form).forEach((f) => f.classList.remove('is-invalid'));
  if (missing.length || !emailOk) {
    const bad = missing.length ? missing : ['email'];
    bad.forEach((k) => form.elements[k].closest('.field').classList.add('is-invalid'));
    form.elements[bad[0]].focus();
    note.textContent = missing.length ? 'Please add your name and email.' : 'That email address looks off.';
    note.classList.add('is-error');
    return;
  }
  note.classList.remove('is-error');
  const subject = `Lesson request: ${data.instrument} (${data.name})`;
  const body = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    data.phone ? `Phone: ${data.phone}` : null,
    `Instrument: ${data.instrument}`,
    '',
    data.message || '',
  ]
    .filter((l) => l !== null)
    .join('\n');
  location.href = `mailto:atkinsmusicstudios@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  note.textContent = 'Your email app should open with everything filled in. Just hit send.';
});
