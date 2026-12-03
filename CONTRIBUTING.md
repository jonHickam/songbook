# Adding a song

Thanks for helping! This songbook only accepts **public domain** songs: in the US, roughly anything first published in 1930 or earlier. Both the tune *and* the words have to be public domain. Watch out for modern translations, added verses, and newer arrangements of old carols.

Not sure? Submit it anyway and say so in the pull request. An automated research comment and the maintainer will help sort it out.

## 1. Make the file

Put the song in the right folder under `songs/` (for example `songs/holiday/`). Name the file after the title in lowercase with dashes: `silent-night.md`.

```markdown
---
title: "Silent Night"
key: Bb
author: "Joseph Mohr (words), Franz Gruber (music)"
year: 1818
source: "https://hymnary.org/text/silent_night_holy_night_all_is_calm"
---

## Verse 1
[Bb]Silent night, holy night,
[F7]All is calm, [Bb]all is bright.
```

Only `title` and `key` are required. The rest is optional, but `author`, `year` and `source` make review much faster.

| Field | Example | Notes |
|---|---|---|
| `title` | `"Silent Night"` | Required |
| `key` | `G`, `Bb`, `F#m` | Required. The key the chords are written in |
| `author` | `"Joseph Mohr"` | Words and/or music |
| `year` | `1818` | First published |
| `source` | a URL | Where the public domain text came from |
| `capo` | `2` | |
| `style` | `"Traditional Hymn"` | Shown under the title |

## 2. Chord rules

- Put chords in square brackets **right before the syllable** where the chord changes: `[G]Dashing through the [C]snow`.
- Chords never go on a line by themselves above the lyrics. If you're copying from a chord-over-lyrics sheet, move each chord into the lyric line.
- Instrumental bars are fine: `| [G] | [C] [D] |`.
- Use `#` and `b` for sharps and flats: `F#m`, `Bb`, `C/G`, `Dsus4`, `Am7b5`. Use `N.C.` for no chord.
- Start each section with `## ` (`## Verse 1`, `## Chorus`). A blank line separates stanzas.
- Lines starting with `> ` are notes (for example "> Repeat the chorus after each verse").
- Use spaces, not tabs.

You can add chords to just the first verse; that's how most of the holiday book is written.

## 3. Submit

**From the GitHub website (no installs):** open the folder on GitHub, choose **Add file → Create new file**, paste your song, and choose **Propose new file**. GitHub makes the fork and pull request for you.

**With git:** fork, add the file, then check it locally before you push:

```sh
npm install
npm run check        # format check
npm run dev          # preview the site at http://localhost:8080
```

## What happens next

1. **Format check** runs on your pull request and points to any line it can't read. Fix those and push again.
2. **Public domain research**: an AI assistant looks up the song's origins and posts what it found, with links. It's advisory and can be wrong; it just saves the maintainer time.
3. The maintainer reviews and merges. The site updates a minute or two later.

## New folders

Create `songs/<folder>/_folder.md`:

```markdown
---
title: "Bluegrass"
description: "Old-time and bluegrass standards."
order: 2
---
```

Songs in a folder are always listed A–Z by title; you don't set their order. `order` here sets where the folder appears on the home page.
