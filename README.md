# GoCraft website

The GoCraft website and docs, styled after the Minecraft UI. It's plain static HTML: what's in the
repository is exactly what's published, with no build step.

## Publishing

In the repository's **Settings → Pages**, set **Source** to **Deploy from a branch**, branch `main`,
folder `/ (root)`. Every push to `main` then republishes the site. The empty `.nojekyll` file tells
GitHub Pages to serve the files as they are.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | The home page. |
| `*.html` | The other doc pages. |
| `assets/css/style.css` | The Minecraft-style look, shared by every page. |
| `assets/js/search.js` | Sidebar search. |
| `assets/img/` | Logo, favicon and the pixel background. |
| `assets/fonts/` | The Monocraft font. |

Every page has the same navbar, sidebar and footer, with the page's content inside `<main>`.

**To edit a page**, change what's inside its `<main>`.

**To add a page**, copy an existing one and replace its `<title>` and `<main>`. Then add a button for it to
the sidebar list in every page, and on the new page put `aria-current="page"` on its own button.

Code blocks are colour-coded with `<span class="k">` for keywords, `<span class="s">` for strings and
`<span class="c">` for comments.

## Previewing locally

Open `index.html` in a browser. Search works fully only when the site is served, for example with
`python3 -m http.server`; from a plain file it matches page titles only.

## License

The code is licensed under BSD-3-Clause. The [Monocraft](https://github.com/IdreesInc/Monocraft) font in
`assets/fonts/` is by Idrees Hassan under the SIL Open Font License 1.1 (`assets/fonts/Monocraft-OFL.txt`).

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
