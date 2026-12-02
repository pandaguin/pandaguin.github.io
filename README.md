# Pandaguin

The home for [Pandaguin projects](https://pandaguin.github.io/).

A small, buildless website with six project cards, original project artwork, a cleaned-up Pandaguin mascot, and a minimalist mascot favicon. Light and dark themes follow the system setting until a visitor chooses a preference; that choice is saved on their device.

## Local preview

```sh
python3 -m http.server 4240 --directory dist
```

Open http://localhost:4240. No dependencies or build step are needed.

## Editing

Project cards and links are in `dist/index.html`. Styles are in `dist/styles.css`; theme behavior is in `dist/theme.js` and `dist/app.js`. Assets are bundled in `dist/assets/` so the hub does not rely on GitHub's API or remote image services. Add or edit a card to update the collection.

## Publishing

GitHub Actions publishes `dist/` to GitHub Pages on pushes to `main`. The workflow can also be started manually. GitHub Pages must use **GitHub Actions** as its source.

## Artwork

The project logos are from their respective Pandaguin repositories. U2 Ranked uses its existing typographic branding. The header mascot was adapted from the supplied image using built-in imagegen, removing decorative white speckles and leaves behind its head while preserving the bamboo in its hand. The favicon is a simplified mascot head created with built-in imagegen for small sizes. Project names and artwork belong to their respective owners.
