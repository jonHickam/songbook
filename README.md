# Sing-Along Songbook

Public domain songs with chords, published as a website anyone can open on a phone, tablet or laptop.

- **Read it:** the site (GitHub Pages) has every song, a key changer, a chords on/off switch, bigger/smaller text, and a printable page per song.
- **Share it:** every song and folder has a QR code.
- **Print it:** each folder has a **Print all songs** page that prints every song in the folder, one song per page.
- **Download it:** every song and every folder has a ready-made PDF, made automatically each time the site publishes.
- **Add a song:** see [CONTRIBUTING.md](CONTRIBUTING.md). Public domain songs only.

## How it works

```
songs/<folder>/<song>.md   Songs: Markdown with [C] chords inline
lib/                       Chord parsing and transposing (shared by the site, the build and the check)
site/                      CSS and browser scripts
scripts/build.js           Builds the static site into dist/
scripts/pdf.js             Prints each song and folder to PDF with headless Chrome (runs when the site publishes)
scripts/check.js           Format check (runs on every pull request)
scripts/research.js        AI public domain research comment (runs on every pull request)
.github/workflows/         Publish, check and research workflows
```

## Run it locally

Needs Node 20.11 or later.

```sh
npm install
npm run dev      # build and serve at http://localhost:8080
npm run check    # check every song's format
```

## Setting up the repository

1. **Settings → Pages → Source:** choose **GitHub Actions**. Every push to `main` republishes the site.
2. **Settings → Secrets and variables → Actions:** add `ANTHROPIC_API_KEY` to turn on the research comments. Without it, everything else still works.
3. Optional: protect `main` and require the **Check song format** check.

## License

The code is open source under the [MIT License](LICENSE). The songs are public domain.
