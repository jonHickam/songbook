// Format check for song files. Usage: node scripts/check.js [files...]  (no args = every song)
// Exits non-zero on any error. In GitHub Actions, errors also show as inline annotations on the PR.
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontMatter, splitLine } from '../lib/song.js';
import { isValidChord, isValidKey } from '../lib/chords.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const SONGS = path.join(ROOT, 'songs');
const inActions = !!process.env.GITHUB_ACTIONS;

function allSongs() {
  return fs.readdirSync(SONGS, { withFileTypes: true }).filter((d) => d.isDirectory())
    .flatMap((d) => fs.readdirSync(path.join(SONGS, d.name)).map((f) => path.join(SONGS, d.name, f)));
}

const files = (process.argv.length > 2 ? process.argv.slice(2).map((f) => path.resolve(f)) : allSongs())
  .filter((f) => f.endsWith('.md') && fs.existsSync(f));

const looksLikeChordLine = (line) => {
  const toks = line.trim().split(/\s+/);
  return toks.length > 0 && toks[0] !== '' && toks.every(isValidChord) && !line.includes('[');
};

let errorCount = 0;
for (const file of files) {
  const rel = path.relative(ROOT, file).replaceAll('\\', '/');
  const errors = [];
  const err = (line, msg) => errors.push({ line, msg });
  const name = path.basename(file);

  if (!rel.startsWith('songs/') || rel.split('/').length !== 3) err(1, 'Songs go in a folder under songs/, e.g. songs/holiday/silent-night.md');
  if (name === '_folder.md') continue;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(name)) err(1, `File name "${name}" should be lowercase words joined by dashes, e.g. silent-night.md`);

  const text = fs.readFileSync(file, 'utf8');
  const { meta, body, bodyStartLine, hasFrontMatter } = parseFrontMatter(text);
  if (!hasFrontMatter) err(1, 'Missing the header block. Start the file with ---, then title: and key:, then ---');
  if (!meta.title) err(1, 'Missing required header "title"');
  if (!meta.key) err(1, 'Missing required header "key"');
  else if (!isValidKey(meta.key)) err(1, `Key "${meta.key}" isn't a key. Use a note name, plus "m" for minor: G, Bb, F#m`);
  if (meta.year && !/^\d{3,4}$/.test(meta.year)) err(1, `Year "${meta.year}" should be a number, e.g. 1818`);
  if (meta.order) err(1, 'Remove the "order" header. Songs are listed A–Z by title automatically.');

  body.split(/\r?\n/).forEach((line, i) => {
    const n = bodyStartLine + i;
    if (line.includes('\t')) err(n, 'Contains a tab character. Use spaces.');
    if (line.startsWith('#') && !line.startsWith('## ')) err(n, 'Section headings use "## ", e.g. ## Verse 1');
    if (/\([A-G][#b]?(m|maj|min|dim|aug|sus)?\d*(\/[A-G][#b]?)?\)/.test(line)) err(n, 'Chords go in [square brackets], not (parentheses): write [C], not (C).');
    if (looksLikeChordLine(line)) err(n, 'Chords on their own line won\'t line up or transpose. Put each chord in [brackets] right before the syllable it goes with.');
    const opens = (line.match(/\[/g) || []).length, closes = (line.match(/\]/g) || []).length;
    if (opens !== closes) { err(n, 'Unmatched [ or ]'); return; }
    for (const seg of splitLine(line)) {
      if (seg.chord !== null && !isValidChord(seg.chord)) err(n, `"[${seg.chord}]" is not a chord the transposer understands (examples: G, Am7, D/F#, Csus4, Bbmaj7)`);
    }
  });

  for (const e of errors) {
    console.log(`${rel}:${e.line}  ${e.msg}`);
    if (inActions) console.log(`::error file=${rel},line=${e.line}::${e.msg}`);
  }
  errorCount += errors.length;
}

console.log(errorCount ? `\n${errorCount} problem(s) in ${files.length} file(s).` : `All ${files.length} file(s) look good.`);
process.exit(errorCount ? 1 : 0);
