# GoCraft website

The GoCraft website, built from the Markdown in [gocraft-docs](https://github.com/GoCraftMC/gocraft-docs)
and styled after the Minecraft UI.

## Publishing

`.github/workflows/pages.yml` builds the site and publishes it to GitHub Pages on every push to `main`,
once a day, and whenever it receives a `docs-updated` repository dispatch. It can also be run by hand
from the Actions tab. Pages must be set to deploy from **GitHub Actions** in the repository settings.

## Building locally

It needs Node 20 or newer and has no dependencies.

```sh
node build.mjs ../gocraft-docs/docs site
```

Then serve `site/`, or open `site/index.html` directly.

The navbar title and links are set in `SITE` at the top of the page section of `build.mjs`, and the
sidebar order in `ORDER`. Images and fonts in `assets/` are copied into the site as they are.

## License

The code is licensed under BSD-3-Clause. The [Monocraft](https://github.com/IdreesInc/Monocraft) font in
`assets/` is by Idrees Hassan under the SIL Open Font License 1.1 (`assets/Monocraft-OFL.txt`).

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
