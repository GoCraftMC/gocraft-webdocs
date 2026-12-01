# GoCraft website

The GoCraft website and docs, styled after the Minecraft UI. It's a plain Jekyll site that GitHub Pages
builds by itself: there is no build script or workflow.

## Publishing

In the repository's **Settings → Pages**, set **Source** to **Deploy from a branch**, branch `main`,
folder `/ (root)`. Every push to `main` then republishes the site.

## Layout

| Path | What it is |
| --- | --- |
| `*.md` | The doc pages, plain Markdown with no front matter. Each page's title is its first heading. |
| `_data/nav.yml` | The sidebar buttons, in order. |
| `_layouts/default.html` | The page template: navbar, sidebar, footer. |
| `_config.yml` | Site title, GitHub link, Markdown settings and plugins. |
| `assets/css/style.css` | The Minecraft-style look. |
| `assets/js/search.js` | Sidebar search. |
| `assets/img/` | Logo, favicon and the pixel background. |
| `assets/fonts/` | The Monocraft font. |
| `404.html` | The not-found page. |

The doc pages are copies of the ones in [gocraft-docs](https://github.com/GoCraftMC/gocraft-docs). Links
between pages are written as `other-page.md`, and GitHub Pages turns them into page links. To add a page,
add the Markdown file and list it in `_data/nav.yml`.

## Previewing locally

With Ruby installed:

```sh
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.

## License

The code is licensed under BSD-3-Clause. The [Monocraft](https://github.com/IdreesInc/Monocraft) font in
`assets/fonts/` is by Idrees Hassan under the SIL Open Font License 1.1 (`assets/fonts/Monocraft-OFL.txt`).

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
