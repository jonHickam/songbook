// Song page controls: transpose, show/hide chords, text size, print.
import { transposeChord, transposeKey } from './chords.js';

const song = document.querySelector('.song');
const originalKey = song.dataset.key;
const storeKey = 'songbook:' + song.dataset.id;
const keyLabel = song.querySelector('.key');
const chordEls = [...song.querySelectorAll('.ch[data-chord]')];

function load() {
  try { return JSON.parse(localStorage.getItem(storeKey)) || {}; } catch { return {}; }
}
function save(state) {
  try { localStorage.setItem(storeKey, JSON.stringify(state)); } catch { /* storage unavailable */ }
}

const state = { shift: 0, size: 1, chords: true, ...load() };

// Font choice applies to every song, so it is stored once for the whole site.
const FONT_KEY = 'songbook:font';
let font = 'typewriter';
try { font = localStorage.getItem(FONT_KEY) === 'narrow' ? 'narrow' : 'typewriter'; } catch { /* storage unavailable */ }
function renderFont() {
  song.classList.toggle('font-narrow', font === 'narrow');
  for (const b of song.querySelectorAll('[data-act="font"]')) b.setAttribute('aria-pressed', String(b.dataset.font === font));
  try { localStorage.setItem(FONT_KEY, font); } catch { /* storage unavailable */ }
}

function render() {
  const key = transposeKey(originalKey, state.shift);
  keyLabel.textContent = key;
  for (const el of chordEls) el.textContent = transposeChord(el.dataset.chord, state.shift, key);
  song.classList.toggle('no-chords', !state.chords);
  song.querySelector('[data-act="chords"]').checked = state.chords;
  song.style.setProperty('--song-scale', state.size);
  save(state);
}

song.querySelector('.toolbar').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'up') state.shift = (state.shift + 1) % 12;
  else if (act === 'down') state.shift = (state.shift + 11) % 12;
  else if (act === 'reset') state.shift = 0;
  else if (act === 'chords') state.chords = e.target.checked;
  else if (act === 'bigger') state.size = Math.min(2, +(state.size + 0.1).toFixed(1));
  else if (act === 'smaller') state.size = Math.max(0.7, +(state.size - 0.1).toFixed(1));
  else if (act === 'print') { window.print(); return; }
  else if (act === 'font') { font = e.target.closest('[data-font]').dataset.font; renderFont(); return; }
  else return;
  render();
});

render();
renderFont();
