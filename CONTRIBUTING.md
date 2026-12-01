# Contributing to Disparity

Disparity is a nonpartisan political project that uses public, verifiable data to bring wealth distribution into public debate. You can contribute a source, a correction, a design idea, a translation or code. Issues and pull requests are welcome in English or Italian. The [community guidelines](CODE_OF_CONDUCT.md) apply to project discussions. [Manifesto in English](https://disparity-eight.vercel.app/about) · [Manifesto in italiano](https://disparity-eight.vercel.app/it/about)

## Start with an issue

Check the [open issues](https://github.com/f-gonzo/disparity/issues) for a related discussion. Add evidence or an example there if the issue already exists.

- **Data and methodology.** Include a versioned atlas link or profile, the territory and year, the figure in question and the source or calculation you checked. For a new dataset, include the publisher, series, coverage, units and reuse terms. [Report a data or methodology issue](https://github.com/f-gonzo/disparity/issues/new?template=data.yml)
- **Bugs and accessibility.** Include the affected page, steps to reproduce, what you expected and what happened. Add the language, browser and device when relevant. [Report a bug](https://github.com/f-gonzo/disparity/issues/new?template=bug.yml)
- **Ideas and language improvements.** Describe the question or task you want to make easier. A sketch, a suggested translation or a real example is enough to start. Discuss larger feature and methodology changes in an issue before implementing them. [Propose a change](https://github.com/f-gonzo/disparity/issues/new?template=proposal.yml)

## Open a pull request

1. Create a branch in your fork or in the repository if you have write access. Follow the [local setup](README.md#run-locally) if your change needs the app.
2. Describe what changes for readers and why. Link the issue when one exists, list the checks you ran and include a screenshot for a visual change.
3. Apply the checks relevant to your change.

| Area | What to review |
| --- | --- |
| Data or calculations | Update the [source inventory](docs/sources.md) with provenance and any change in method. Record the source edition, units and input series so reviewers can reproduce the result. Retain published snapshot revisions and dated fortune editions referenced by existing links. |
| Charts and sharing | Verify that the territory, year, metric, figure and attribution agree across the atlas, the shared page and the affected image or video. Test an older shared link if you change its format or resolution. |
| Translations | Keep English and Italian source copy aligned. The language selector covers 27 languages. Review related strings in [UI messages](src/lib/messages/translations.json) and [artwork labels](src/lib/messages/artwork-labels.json). Preserve placeholders such as `{arg1}` and check how the copy fits on a narrow screen. Keep server and browser territory labels consistent. |
| Accessibility | For changes to interactive views, check keyboard navigation and focus, narrow screens, and reduced motion where animation is involved. |

## Checks

Use the first block for app changes and run the Python suite when touching importers or generated data.

```sh
pnpm lint
pnpm typecheck
pnpm test
```

```sh
python3 -m unittest discover -s scripts -p 'test_*.py'
```

For route, interaction or export changes, run the browser suite against a production build. On Linux, use `pnpm exec playwright install --with-deps chromium` if browser system dependencies are missing.

```sh
pnpm build
pnpm exec playwright install chromium
PLAYWRIGHT_PRODUCTION=1 pnpm test:e2e
```

For exporter changes, also check a download in Safari and Chrome and exercise the direct MP4 fallback on the deployment preview. For a documentation-only change, check the rendered Markdown, links and any commands or examples you changed.

## Maintaining the published app

The repository uses the Next.js preset on Vercel with `main` as the production branch. Review pull request previews, require the **Validate app** CI check before merging and verify the direct MP4 fallback before promoting a release. Rate limit requests to `/api/share/*/video` on Vercel. The endpoint validates atlas states and serves cacheable clips. The browser handles encoding where supported.

The weekly WID refresh workflow stages data updates on `automation/wid-data` for review. The workflow summary links to the comparison. Review the inputs and keep prior revisions so published comparisons still resolve. [Refresh instructions and source terms](docs/sources.md)
