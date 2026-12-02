# Pandaguin

The home for [Pandaguin projects](https://pandaguin.github.io/).

A small website with automatically discovered project cards, original project artwork, a cleaned-up Pandaguin mascot, and a minimalist mascot favicon. Light and dark themes follow the system setting until a visitor chooses a preference; that choice is saved on their device.

## Local preview

```sh
python3 -m http.server 4240 --directory dist
```

Open http://localhost:4240. No dependencies or build step are needed.

## Editing

New public, non-fork repositories owned by `pandaguin` appear automatically. The hub's own repository is excluded. No hub edit is needed when creating a project or making a private repository public.

The page checks GitHub's public API on each visit. An hourly GitHub Actions refresh also embeds a complete snapshot in the published HTML, so the collection still works without JavaScript, offline after loading, or when GitHub's public API is unavailable or rate-limited. Scheduled runs can be delayed by GitHub; live discovery does not wait for them. The workflow updates the deployed artifact, not the repository history.

New cards use the repository name, description, and language. Set the repository's **About → Website** field for a published link; otherwise enabled GitHub Pages supplies its standard URL. Otherwise the latest published GitHub Release is linked when available. If none exists, the card says “Not published yet” and links to the repository. Artwork is detected from conventional `logo`, `icon`, `apple-touch-icon`, or `favicon` image files, including inside asset directories or an image named after the repository. A monogram is used if no suitable logo exists or loads. New artwork is served from the public repository. Private repository details are never published.

`dist/project-overrides.json` preserves custom copy, logos, ordering, and download links for the original projects; optional entries can customize future projects. Styles are in `dist/styles.css`; theme behavior is in `dist/theme.js` and `dist/app.js`. Shared discovery/rendering is in `dist/projects.mjs`, with browser refresh in `dist/discover.js`.

## Publishing

GitHub Actions refreshes the project list and publishes `dist/` to GitHub Pages on pushes to `main`, hourly at 17 minutes past the hour, or on a manual run. GitHub Pages must use **GitHub Actions** as its source. The workflow uses its existing read-only GitHub token; no personal access token or external service is needed.

To regenerate the checked-in fallback locally with Node 24 or newer:

```sh
node scripts/update-projects.mjs
node --test
```

## Artwork

The project logos are from their respective Pandaguin repositories. U2 Ranked uses its existing typographic branding. The header mascot was adapted from the supplied image using built-in imagegen, removing decorative white speckles and leaves behind its head while preserving the bamboo in its hand. The favicon is a simplified mascot head created with built-in imagegen for small sizes. Project names and artwork belong to their respective owners.
