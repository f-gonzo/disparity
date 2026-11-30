# Contributing

Use a branch for each change and open a pull request with the behavior changed and the checks run. Include a screenshot for a visible atlas change.

- Keep the English and Italian views in sync.
- For changes to a chart or share format, verify the same territory, year, and value across the atlas, image, video, and shared page.
- Version and retain published snapshots so shared links continue to show the same data. Include the source and any update to the methodology.
- Run the checks in the [README](README.md). When changing the exporter, check a download on Safari and Chrome and exercise the direct server fallback on a Vercel preview.

The language selector covers 27 languages. English and Italian source copy lives with the components. The other translations are checked into `src/lib/messages/translations.json`. Preserve any placeholders in braces when editing a translation. The Atlas uses the same country labels on the server and in the browser.
