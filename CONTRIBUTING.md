# Contributing to Disparity

Disparity is a nonpartisan political project that uses public, verifiable data to bring wealth distribution into public debate. You can contribute a source, a correction, a design idea, a translation or code. Issues and pull requests are welcome in English or Italian. The [community guidelines](CODE_OF_CONDUCT.md) apply to project discussions. [Manifesto in English](https://www.disparityproject.org/about) · [Manifesto in italiano](https://www.disparityproject.org/it/about)

## Start with an issue

Check the [open issues](https://github.com/f-gonzo/disparity/issues) for a related discussion. Add evidence or an example there if the issue already exists.

| What you want to contribute | Where to start |
| --- | --- |
| A source, correction or methodology question | [Data and methodology](https://github.com/f-gonzo/disparity/issues/new?template=data.yml) |
| Coverage for another country or territory | [Add a country](https://github.com/f-gonzo/disparity/issues/new?template=country.yml) |
| A clearer chart, better interaction or translation | [Improve the interface](https://github.com/f-gonzo/disparity/issues/new?template=interface.yml) |
| A new use case or capability | [Suggest a feature](https://github.com/f-gonzo/disparity/issues/new?template=proposal.yml) |
| A problem you can reproduce | [Report a bug](https://github.com/f-gonzo/disparity/issues/new?template=bug.yml) |

Discuss larger features and methodology changes in an issue before implementing them. For a reproducible problem, the page or shared link, expected result and steps are the most useful details.

## Extend coverage or improve a dataset

Start with one territory, one indicator or a small sample. Include the publisher, exact table or series, release date or revision, observation years, geography, units and reuse terms when known. A candidate source is a contribution even if the series needs more research.

- **Wealth atlas.** Check the WID series and definitions already used by the atlas, including adult population, percentile coverage, missing values and imputation. Point to a few observations that another contributor can reproduce. [Wealth data and calculations](docs/sources.md#wealth-distribution)
- **Housing.** Identify what the rental or purchase series measures, which market and geography it represents, and which gross wage series matches the observations. Flag differences such as new versus existing tenancies, first-time buyer prices versus an entry-level reference, and breaks in the historical series. [Housing sources and caveats](docs/sources.md#housing-affordability)
- **Interface.** For a data change that adds coverage, check the map, selectors and data notes in English and Italian. Make gaps and source differences visible. For a change to a published wealth result, verify an older shared link against its pinned dataset revision.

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

For exporter changes, also check a download in Safari and Chrome and exercise the direct MP4 fallback on the deployment preview. For documentation changes, check the rendered Markdown, links and any commands or examples you changed. Use the [QA workflow](docs/qa.md) for a focused review of changes to sources, calculations, translations or the interface.

## Maintaining the published app

The repository uses the Next.js preset on Vercel with `main` as the production branch. Review pull request previews, require the **Validate app** CI check before merging and verify the direct MP4 fallback before promoting a release. Rate limit requests to `/api/share/*/video` on Vercel. The endpoint validates atlas states and serves cacheable clips. The browser handles encoding where supported.

The weekly WID refresh workflow stages data updates on `automation/wid-data` for review. The workflow summary links to the comparison. Review the inputs and keep prior revisions so published comparisons still resolve. [Refresh instructions and source terms](docs/sources.md)
