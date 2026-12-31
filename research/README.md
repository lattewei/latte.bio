# Research

Static research section for `latte.bio`, rendered in the browser from Markdown files.
There is no build step and nothing to install.

## Layout

- `research/index.html`: page shell.
- `research/articles.json`: list of Markdown files to show.
- `research/articles/*.md`: notes, one file per article.
- `research/articles/images/`: figures referenced by the notes.
- `assets/css/research.css`: layout and prose styles.
- `assets/js/research.js`: loading, Markdown rendering, table of contents, sidebar.
- `assets/vendor/`: vendored `markdown-it`, KaTeX, and the math plugin.

## Writing a note

Create `research/articles/my-note.md` with front matter:

```md
---
title: My note title
description: One sentence shown in the overview and under the title.
date: 2026-12-31
---

Paragraph with inline math $E = mc^2$ and a display equation:

$$
E = mc^2
$$
```

Then add the filename to `research/articles.json`:

```json
{
  "articles": [
    "photovoltaic-digital-twin.md",
    "my-note.md"
  ]
}
```

Notes are listed newest first by `date`.
Inline math uses `$...$` and display math uses `$$` on its own lines.
Tables, lists, blockquotes, and fenced code blocks are supported.

Images live in `research/articles/images/` and are referenced relative to `research/articles/`:

```md
![Alt text](images/figure.svg "Figure 1. Caption shown under the image.")
```

A paragraph that contains only an image becomes a figure, and the image title becomes the caption.
Links to other notes use the Markdown filename, for example `[Other note](other-note.md)`.
External links open in a new tab.

## Preview locally

The page fetches Markdown and JSON files, so it must be served over HTTP.
From the repository root:

```
python -m http.server 8000
```

Then open `http://localhost:8000/research/` and `http://localhost:8000/research/?article=photovoltaic-digital-twin`.

## Hosting

The section lives at `https://latte.bio/research/` once the repository is served under that domain.

`blog.latte.bio` needs a separate setup because GitHub Pages allows one custom domain per Pages site.
Two workable options:

- Serve the folder from a second static host or a separate Pages repository whose root contains this folder, with the `../assets` paths and home links adjusted for the root.
- Redirect `https://blog.latte.bio/` to `https://latte.bio/research/` at the DNS provider or registrar.

No DNS or Pages settings are changed by this repository.
