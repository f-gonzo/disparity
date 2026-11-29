# Disparity

Disparity puts individual billionaire fortunes in perspective by comparing them with the combined net wealth of adults, starting with the poorest. The wealth atlas is the English homepage at `/`, with an Italian edition at `/it`. The searchable Gapminder directory is at `/billionaires` and `/it/billionaires`.

The interactive atlas uses annual World Inequality Database estimates for the world and 35 countries across Europe, North America and Oceania. Pan or zoom the map, open the historical timeline from the year in the side panel, or share a result as a Story, feed or wide PNG, an animated MP4 or a permanent link. Each media format supports a population grid, a proportional comparison or a front page design. The atlas also links to recent SEC Form 4 filings for Amazon, Meta and Nvidia insiders.

## Run locally

Use Node.js 24 and pnpm 10.32.1.

```sh
npm install --global pnpm@10.32.1
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. The atlas reads the versioned snapshot from the repository. The filings view reads SEC EDGAR on the server. Optional settings are documented in [.env.example](.env.example).

## Tests

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

## Data and publishing

- See the [source inventory](docs/sources.md) for the covered series, provenance, and data refresh instructions.
- A shared URL contains its dataset revision, year, metric, and selected territories. Retain previous snapshots when updating the data.
- Link the GitHub repository to Vercel with the Next.js preset and `main` as the production branch. Use pull request previews and require the **Validate app** CI check before merging. Verify the direct MP4 fallback on the preview before promoting a release.
- Rate limit requests to `/api/share/*/video` on Vercel. The API accepts validated atlas states and serves short cacheable clips. The browser handles encoding when it can.

The [MIT license](LICENSE) applies to the application code. The source inventory documents the terms for datasets and map geometry.
