// Prints every song page, and every folder's "Print all songs" page, to PDF with headless Chrome.
// Run after `PDF_LINKS=1 npm run build` (which writes dist/pdf-jobs.json). Uses the site's own print styles.
// CHROME can point at the browser; otherwise google-chrome / chromium on the PATH is used.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';

const DIST = path.resolve(import.meta.dirname, '..', 'dist');
const SITE_URL = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, '');
const BASE = new URL(SITE_URL + '/').pathname; // pages link to assets under this path
const PARALLEL = 4;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { execFileSync('which', [name], { stdio: 'ignore' }); return name; } catch {}
  }
  throw new Error('No Chrome found. Set CHROME to the browser executable.');
}

function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!p.startsWith(BASE)) { res.writeHead(404).end(); return; }
    let file = path.join(DIST, p.slice(BASE.length));
    if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function printPdf(chrome, url, out) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'songbook-pdf-'));
  const args = ['--headless', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
    `--user-data-dir=${profile}`, '--no-pdf-header-footer', '--virtual-time-budget=5000',
    `--print-to-pdf=${out}`, url];
  return new Promise((resolve, reject) => {
    execFile(chrome, args, { timeout: 60_000 }, (err) => {
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} // Windows can hold it briefly
      if (!err && fs.existsSync(out) && fs.statSync(out).size > 0) resolve();
      else reject(new Error(`Could not print ${url}: ${err?.message || 'no PDF written'}`));
    });
  });
}

const jobsFile = path.join(DIST, 'pdf-jobs.json');
if (!fs.existsSync(jobsFile)) throw new Error('dist/pdf-jobs.json is missing. Build with PDF_LINKS=1 first.');
const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
const chrome = findChrome();
const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const queue = [...jobs];
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  for (let job; (job = queue.shift());) {
    try {
      await printPdf(chrome, origin + BASE + job.page, path.join(DIST, job.out));
      console.log(`  ${job.out}`);
    } catch (e) {
      failed++;
      console.error(`::error::${e.message}`);
    }
  }
}));

server.close();
fs.rmSync(jobsFile);
console.log(`Made ${jobs.length - failed} of ${jobs.length} PDFs.`);
if (failed) process.exit(1);
