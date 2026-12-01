# Disparity

**An open, nonpartisan political project on wealth inequality.**

How many adults, starting with those who have the least, would have to combine their net wealth to match the wealth of the richest 0.1%? How does that answer change across countries or over time?

Disparity aims to put wealth distribution back at the center of public debate. As wealth concentrates, people who start with little can find it harder to afford a home, access capital or build wealth of their own. We use public, verifiable data to ask who benefits from the rules as they stand and which reforms could make capitalism fairer.

The open-source atlas is our first step. Anyone can check a comparison, challenge an estimate, bring better evidence or find a clearer way to explain the data.

[Read the Manifesto](https://disparity-eight.vercel.app/about) · [Explore the atlas](https://disparity-eight.vercel.app/) · [Browse the billionaire directory](https://disparity-eight.vercel.app/billionaires) · [Contribute](#contribute) · [Leggi in italiano](README.it.md)

[![World, 2024. The richest 0.1% held as much net wealth as the poorest 84.7% of adults combined, according to an imputed WID estimate.](docs/images/wealth-atlas-en.png)](https://disparity-eight.vercel.app/s/1.en.wid-9ac78ed66f3e9951.WO._.2024.top01)

**Try a comparison.** In the 2024 world estimate, the richest 0.1% held as much net wealth as the poorest 84.7% of adults combined, about 4.65 billion people. WID flags the underlying observation as imputed, meaning it was estimated to fill a gap in the source data. Open the example, pick a country or a year, and see how the comparison changes. [Open the versioned 2024 view](https://disparity-eight.vercel.app/s/1.en.wid-9ac78ed66f3e9951.WO._.2024.top01)

## What you can explore

| Where | What you can do |
| --- | --- |
| [Wealth atlas](https://disparity-eight.vercel.app/) | Explore the world and 35 countries. Switch between the top 0.1% and top 1%, open the timeline, or see how wealth is distributed across groups. |
| [Billionaire directory](https://disparity-eight.vercel.app/billionaires) | Search 4,119 entries from Gapminder’s 2025 archive and see how individual fortunes compare with the combined wealth of adults at the bottom. Featured profiles have separately sourced, dated estimates. |
| **Share a view** | Copy a link to the underlying data revision, download a PNG, or make a short animated MP4 from the atlas. |

## How to read the numbers

- **Net wealth** is the value of assets minus debts. The WID series covers adults aged 20 and over, with wealth split equally between partners.
- **The 84.7% is a share of adults.** We add up the estimated net wealth of successive groups, starting at the bottom and including negative values, until the total matches the group or fortune being compared. The crossing point is estimated within a percentile bracket.
- **Dates and currency bases matter.** The world atlas uses WID’s purchasing-power-parity series. Comparisons with individual fortunes use market exchange rates, and the featured estimates and Gapminder archive have different dates and dollar bases.

The source inventory documents coverage, calculations, data refreshes and the terms for reusing datasets, maps and portraits. [Data and methodology](docs/sources.md)

## Contribute

Start with a comparison you find surprising, a source you can verify, or a part of the atlas you found hard to use. You’re welcome to open an issue in English or Italian, even if you’ve never submitted a pull request.

| If you want to… | A good first contribution |
| --- | --- |
| **Check a number or add evidence** | Share the atlas link, the figure in question and the source or calculation you used to check it. |
| **Make a result easier to understand** | Share a sketch, an example from a lesson or article, or the point where a chart, label or caption became unclear. |
| **Review a translation or improve accessibility** | Pick one screen. Share its language or browser, the wording or interaction that caused trouble, and what would help. |
| **Improve the code** | Pick a small issue or share a reproducible bug. For a larger change, start with a proposal so the community can discuss it. |

[Open an issue](https://github.com/f-gonzo/disparity/issues/new/choose) · [Browse open issues](https://github.com/f-gonzo/disparity/issues) · [Contribution guide](CONTRIBUTING.md) · [Community guidelines](CODE_OF_CONDUCT.md)

### What we could build together

- **Broader coverage.** Which countries or historical series could we add with comparable definitions and clear reuse terms?
- **Easier verification.** What source details or calculation steps should a reader be able to check directly from a chart or shared image?
- **More ways to use the atlas.** What would make it easier to explore with a keyboard, teach from in a classroom, or cite in an article?

These are starting points for discussion. Share the question you would tackle, who it would help and one small change we could try. [Propose an idea](https://github.com/f-gonzo/disparity/issues/new?template=proposal.yml)

## Run locally

Use Node.js 24 and pnpm 10.32.1.

```sh
git clone https://github.com/f-gonzo/disparity.git
cd disparity
npm install --global pnpm@10.32.1
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The atlas and directory use data checked into the repository and run without credentials. The filings panel fetches SEC EDGAR on the server and can fall back to archived filings. Optional environment variables are listed in [.env.example](.env.example).

| Path | What’s there |
| --- | --- |
| [`src/app/`](src/app) and [`src/components/`](src/components) | Next.js routes, atlas, directory and sharing interface |
| [`src/lib/`](src/lib) | Calculations, data loaders, translations and export rendering |
| [`data/`](data) and [`scripts/`](scripts) | Versioned datasets, provenance records and import tools |
| [`tests/`](tests) and [`.github/workflows/`](.github/workflows) | App tests, continuous integration and the WID refresh workflow |

Run `pnpm lint`, `pnpm typecheck` and `pnpm test` before submitting a code change. The contribution guide has the Python, browser and production checks. [Development checks](CONTRIBUTING.md#checks)

## License

The original application code is available under the [MIT License](LICENSE). Third-party data, maps and images have their own terms and attribution. [Source inventory](docs/sources.md)
