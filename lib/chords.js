// Chord parsing and transposition, shared by the build, the format check and the browser.

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

// Root, optional accidental, quality (m, maj7, sus4, 7b5, add9, ...), optional /bass note.
const CHORD_RE = /^([A-G])([#b]?)((?:maj|min|m|dim|aug|sus|add|M|\d|[#b](?=\d)|\+|°|ø|\(|\))*)(?:\/([A-G])([#b]?))?$/;
const KEY_RE = /^([A-G])([#b]?)(m?)$/;

export function parseChord(text) {
  if (text === 'N.C.') return { noChord: true };
  const m = CHORD_RE.exec(text);
  if (!m) return null;
  return { root: m[1] + m[2], quality: m[3], bass: m[4] ? m[4] + m[5] : null };
}

export function isValidChord(text) {
  return parseChord(text) !== null;
}

export function isValidKey(text) {
  return KEY_RE.test(text);
}

function noteIndex(note) {
  const i = SHARPS.indexOf(note);
  return i >= 0 ? i : FLATS.indexOf(note);
}

function shiftNote(note, semitones, useFlats) {
  const i = (noteIndex(note) + semitones + 120) % 12;
  return (useFlats ? FLATS : SHARPS)[i];
}

export function transposeKey(key, semitones) {
  const m = KEY_RE.exec(key);
  if (!m) return key;
  const minor = m[3];
  const sharpName = shiftNote(m[1] + m[2], semitones, false) + minor;
  const flatName = shiftNote(m[1] + m[2], semitones, true) + minor;
  return FLAT_KEYS.has(flatName) ? flatName : sharpName;
}

export function usesFlats(key) {
  return FLAT_KEYS.has(key);
}

export function transposeChord(text, semitones, targetKey) {
  const c = parseChord(text);
  if (!c || c.noChord || semitones % 12 === 0) return text;
  const flats = usesFlats(targetKey);
  const root = shiftNote(c.root, semitones, flats);
  const bass = c.bass ? '/' + shiftNote(c.bass, semitones, flats) : '';
  return root + c.quality + bass;
}
