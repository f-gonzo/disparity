# Disparity

Disparity is an interactive atlas of personal wealth inequality. Explore the world, the United States, and the 27 European Union countries. Compare two territories in the same year, play the historical series, and turn a result into a vertical PNG or MP4 with a permanent link.

The atlas uses annual World Inequality Database estimates. A separate view shows recent SEC Form 4 transactions filed by Amazon, Meta, and Nvidia insiders. The English home is at `/` and the Italian home is at `/it`.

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
