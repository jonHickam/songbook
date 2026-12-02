// Reads a song file (front matter + sections of lyric lines with inline [chords]).

export function parseFrontMatter(text) {
  const meta = {};
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { meta, body: text, bodyStartLine: 1, hasFrontMatter: false };
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let value = kv[2].trim();
    if (/^".*"$|^'.*'$/.test(value)) value = value.slice(1, -1);
    meta[kv[1]] = value;
  }
  const bodyStartLine = m[0].split('\n').length;
  return { meta, body: text.slice(m[0].length), bodyStartLine, hasFrontMatter: true };
}

// Splits a line into [{chord, text}] segments. Text before the first chord has chord = null.
export function splitLine(line) {
  const segs = [];
  const re = /\[([^\]]*)\]/g;
  let last = 0, chord = null, m;
  while ((m = re.exec(line))) {
    const text = line.slice(last, m.index);
    if (text || chord !== null) segs.push({ chord, text });
    chord = m[1];
    last = re.lastIndex;
  }
  const tail = line.slice(last);
  if (tail || chord !== null) segs.push({ chord, text: tail });
  return segs;
}

export function parseSong(text) {
  const { meta, body, bodyStartLine } = parseFrontMatter(text);
  const notes = [];
  const sections = [];
  let current = null;
  body.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/\s+$/, '');
    const lineNo = bodyStartLine + i;
    if (line.startsWith('## ')) {
      current = { name: line.slice(3).trim(), lines: [] };
      sections.push(current);
    } else if (line.startsWith('> ')) {
      notes.push(line.slice(2));
    } else if (line === '') {
      if (current && current.lines.length) current.lines.push(null); // stanza break
    } else {
      if (!current) { current = { name: '', lines: [] }; sections.push(current); }
      current.lines.push({ lineNo, segs: splitLine(line) });
    }
  });
  for (const s of sections) while (s.lines.length && s.lines.at(-1) === null) s.lines.pop();
  return { meta, notes, sections };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function renderLine(segs) {
  const hasChords = segs.some((s) => s.chord !== null);
  if (!hasChords) return `<div class="line lyric-only">${esc(segs.map((s) => s.text).join(''))}</div>`;
  const lyricText = segs.map((s) => s.text).join('').replace(/[|\s]/g, '');
  const cls = lyricText ? 'line' : 'line chord-only';
  const inner = segs.map((s) => {
    const ch = s.chord === null ? '' : `<span class="ch" data-chord="${esc(s.chord)}">${esc(s.chord)}</span>`;
    return `<span class="seg">${ch || '<span class="ch"></span>'}<span class="ly">${esc(s.text) || '&nbsp;'}</span></span>`;
  }).join('');
  return `<div class="${cls}">${inner}</div>`;
}

export function renderSongBody(song) {
  const notes = song.notes.length ? `<aside class="notes">${song.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</aside>` : '';
  const sections = song.sections.map((s) => {
    const head = s.name ? `<h2>${esc(s.name)}</h2>` : '';
    const lines = s.lines.map((l) => (l === null ? '<div class="stanza-break"></div>' : renderLine(l.segs))).join('\n');
    return `<section class="part">${head}\n${lines}</section>`;
  }).join('\n');
  return notes + sections;
}

export { esc };
