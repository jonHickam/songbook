// Builds the static site into dist/. SITE_URL is the public address, used for QR codes and links.
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import { parseSong, parseFrontMatter, renderSongBody, esc } from '../lib/song.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const SONGS = path.join(ROOT, 'songs');
const DIST = path.join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, '');
const BASE = new URL(SITE_URL + '/').pathname; // e.g. "/songbook/"
const SITE_NAME = process.env.SITE_NAME || 'Sing-Along Songbook';
// PDF_LINKS=1 adds "Download PDF" links and writes dist/pdf-jobs.json for scripts/pdf.js.
const PDF_LINKS = process.env.PDF_LINKS === '1';
const REPO_URL = process.env.REPO_URL
  || (process.env.GITHUB_REPOSITORY ? `https://github.com/${process.env.GITHUB_REPOSITORY}` : '');

const url = (p) => SITE_URL + '/' + p;
const href = (p) => BASE + p;

async function qr(target) {
  return QRCode.toString(target, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
}

function page({ title, body, crumbs = [], script = '' }) {
  const nav = [`<a href="${href('')}">${esc(SITE_NAME)}</a>`, ...crumbs].join(' <span>›</span> ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(SITE_NAME)}</title>
<link rel="stylesheet" href="${href('assets/style.css')}">
</head>
<body>
<header class="top"><nav>${nav}</nav></header>
<main>
${body}
</main>
<footer>Public domain songs. ${REPO_URL ? `Want to add one? See <a href="${REPO_URL}/blob/main/CONTRIBUTING.md">how to contribute</a>.` : 'Want to add one? See CONTRIBUTING.md in the repo.'}</footer>
${script}
</body>
</html>`;
}

function write(rel, html) {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function loadFolders() {
  return fs.readdirSync(SONGS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const dir = path.join(SONGS, d.name);
      const folderFile = path.join(dir, '_folder.md');
      const fm = fs.existsSync(folderFile) ? parseFrontMatter(fs.readFileSync(folderFile, 'utf8')) : { meta: {}, body: '' };
      const songs = fs.readdirSync(dir)
        .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
        .map((f) => {
          const song = parseSong(fs.readFileSync(path.join(dir, f), 'utf8'));
          return { slug: f.replace(/\.md$/, ''), ...song };
        })
        .sort((a, b) => a.meta.title.localeCompare(b.meta.title, 'en', { sensitivity: 'base', numeric: true })); // always A–Z by title
      return {
        slug: d.name,
        title: fm.meta.title || d.name,
        description: fm.meta.description || fm.body.trim(),
        order: Number(fm.meta.order) || 999,
        songs,
      };
    })
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

async function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'site'))) fs.copyFileSync(path.join(ROOT, 'site', f), path.join(DIST, 'assets', f));
  fs.copyFileSync(path.join(ROOT, 'lib', 'chords.js'), path.join(DIST, 'assets', 'chords.js'));
  // Song sheet fonts (OFL-1.1), served from the site itself rather than a font CDN
  fs.mkdirSync(path.join(DIST, 'assets', 'fonts'));
  for (const name of ['courier-prime', 'roboto-condensed']) {
    for (const weight of [400, 700]) {
      const file = `${name}-latin-${weight}-normal.woff2`;
      fs.copyFileSync(path.join(ROOT, 'node_modules', '@fontsource', name, 'files', file), path.join(DIST, 'assets', 'fonts', file));
    }
  }

  const folders = loadFolders();
  const searchIndex = [];
  const pdfJobs = [];

  for (const folder of folders) {
    const folderPath = `${folder.slug}/`;
    const printSheets = [];
    for (const song of folder.songs) {
      const songPath = `${folder.slug}/${song.slug}/`;
      const m = song.meta;
      searchIndex.push({ title: m.title, folder: folder.title, href: href(songPath) });
      const facts = [m.author && (/^(traditional|anonymous|unknown)\b/i.test(m.author) ? esc(m.author) : `By ${esc(m.author)}`), m.year && esc(m.year), m.style && esc(m.style)].filter(Boolean).join(' · ');
      const copyright = m.copyright ? `<p class="copyright">${esc(m.copyright)}</p>` : '';
      const head = `
  <div class="song-head">
    <div>
      <h1>${esc(m.title)}</h1>
      ${facts ? `<p class="facts">${facts}</p>` : ''}
      ${copyright}
    </div>
    <figure class="qr">${await qr(url(songPath))}<figcaption>Scan to open this song</figcaption></figure>
  </div>`;
      printSheets.push(`<article class="song print-song">${head}\n  <div class="sheet">\n${renderSongBody(song)}\n  </div>\n</article>`);
      const body = `
<article class="song" data-key="${esc(m.key)}" data-id="${esc(songPath)}">${head}
  <div class="toolbar" role="toolbar" aria-label="Song controls">
    <span class="group"><span class="label">Key</span>
      <button type="button" data-act="down" aria-label="Transpose down a half step">−</button>
      <strong class="key" aria-live="polite">${esc(m.key)}</strong>
      <button type="button" data-act="up" aria-label="Transpose up a half step">+</button>
      <button type="button" data-act="reset" class="link">Original</button>
    </span>
    <span class="group">
      <label><input type="checkbox" data-act="chords" checked> Chords</label>
    </span>
    <span class="group"><span class="label">Text</span>
      <button type="button" data-act="smaller" aria-label="Smaller text">A−</button>
      <button type="button" data-act="bigger" aria-label="Larger text">A+</button>
    </span>
    <span class="group font-choice" role="group" aria-label="Font"><span class="label">Font</span>
      <button type="button" data-act="font" data-font="typewriter" aria-pressed="true">Typewriter</button>
      <button type="button" data-act="font" data-font="narrow" aria-pressed="false">Narrow</button>
    </span>
    <button type="button" data-act="print">Print</button>${PDF_LINKS ? `
    <a href="${song.slug}.pdf" download>Download PDF</a>` : ''}
  </div>
  <div class="sheet">
${renderSongBody(song)}
  </div>
</article>`;
      pdfJobs.push({ page: songPath, out: `${songPath}${song.slug}.pdf` });
      write(songPath + 'index.html', page({
        title: m.title,
        crumbs: [`<a href="${href(folderPath)}">${esc(folder.title)}</a>`],
        body,
        script: `<script type="module" src="${href('assets/song.js')}"></script>`,
      }));
    }

    const list = folder.songs.map((s) => `<li><a href="${href(`${folder.slug}/${s.slug}/`)}">${esc(s.meta.title)}</a> <span class="key-tag">${esc(s.meta.key)}</span></li>`).join('\n');
    write(folderPath + 'index.html', page({
      title: folder.title,
      body: `
<div class="song-head">
  <div>
    <h1>${esc(folder.title)}</h1>
    ${folder.description ? `<p class="facts">${esc(folder.description)}</p>` : ''}
    <p><a href="${href(folderPath + 'print/')}">Print all songs</a> <span class="facts">(each song on its own page)</span>${PDF_LINKS ? ` · <a href="${folder.slug}.pdf" download>Download all as PDF</a>` : ''}</p>
  </div>
  <figure class="qr">${await qr(url(folderPath))}<figcaption>Scan to open this folder</figcaption></figure>
</div>
<ol class="song-list">${list}</ol>`,
    }));

    pdfJobs.push({ page: folderPath + 'print/', out: `${folderPath}${folder.slug}.pdf` });
    write(folderPath + 'print/index.html', page({
      title: `${folder.title} (print)`,
      crumbs: [`<a href="${href(folderPath)}">${esc(folder.title)}</a>`],
      body: `
<div class="toolbar noprint" role="toolbar" aria-label="Print controls">
  <span class="group">${folder.songs.length} songs, each on its own page</span>
  <span class="group"><label><input type="checkbox" id="print-chords" checked> Chords</label></span>
  <button type="button" id="print-all">Print all songs</button>
</div>
${printSheets.join('\n')}`,
      script: `<script>
document.getElementById('print-all').addEventListener('click', () => window.print());
document.getElementById('print-chords').addEventListener('change', (e) => document.body.classList.toggle('no-chords', !e.target.checked));
</script>`,
    }));
  }

  const folderCards = folders.map((f) => `<li><a href="${href(f.slug + '/')}"><strong>${esc(f.title)}</strong><span>${f.songs.length} songs</span></a></li>`).join('\n');
  write('index.html', page({
    title: 'Home',
    body: `
<div class="song-head">
  <div>
    <h1>${esc(SITE_NAME)}</h1>
    <p class="facts">Lyrics and chords for singing together. Pick a folder, or search every song.</p>
  </div>
  <figure class="qr">${await qr(url(''))}<figcaption>Scan to open the songbook</figcaption></figure>
</div>
<input type="search" id="search" placeholder="Search songs" aria-label="Search songs">
<ul id="results" class="song-list" hidden></ul>
<ul class="folders">${folderCards}</ul>`,
    script: `<script type="module" src="${href('assets/search.js')}"></script>`,
  }));
  write('assets/songs.json', JSON.stringify(searchIndex));
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
  if (PDF_LINKS) fs.writeFileSync(path.join(DIST, 'pdf-jobs.json'), JSON.stringify(pdfJobs));

  const total = folders.reduce((n, f) => n + f.songs.length, 0);
  console.log(`Built ${total} songs in ${folders.length} folder(s) → dist/  (SITE_URL=${SITE_URL})`);
}

build();
