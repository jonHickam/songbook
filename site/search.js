// Home page search across every song title.
const input = document.getElementById('search');
const results = document.getElementById('results');
const songs = await fetch(new URL('songs.json', import.meta.url)).then((r) => r.json());

input.addEventListener('input', () => {
  const q = input.value.trim().toLowerCase();
  results.hidden = !q;
  if (!q) return;
  const hits = songs.filter((s) => s.title.toLowerCase().includes(q));
  results.replaceChildren(...(hits.length ? hits : [null]).map((s) => {
    const li = document.createElement('li');
    if (!s) { li.textContent = 'No songs match.'; return li; }
    const a = document.createElement('a');
    a.href = s.href;
    a.textContent = s.title;
    const tag = document.createElement('span');
    tag.className = 'key-tag';
    tag.textContent = s.folder;
    li.append(a, ' ', tag);
    return li;
  }));
});
