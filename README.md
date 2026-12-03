# Disparity

**An open-source atlas of wealth inequality and housing affordability.**

[![CI](https://github.com/f-gonzo/disparity/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/f-gonzo/disparity/actions/workflows/ci.yml) [![MIT license](https://img.shields.io/badge/license-MIT-333333.svg)](LICENSE)

[Explore the atlas](https://www.disparityproject.org/) · [Housing affordability](https://www.disparityproject.org/housing) · [Manifesto](https://www.disparityproject.org/about) · [Contribute](#contribute) · [Leggi in italiano](README.it.md)

How many adults, starting with those who have the least, would need to combine their net wealth to match the richest 0.1%? How much of a average salary goes toward rent, and how has that changed over time?

Disparity is a nonpartisan political project that uses publicly verifiable data to put wealth distribution back at the center of public debate. We use the atlas to examine how wealth concentration affects access to housing and capital, and to give people evidence they can check and improve.

[![2024 world estimate from WID. The richest 0.1% held as much net wealth as the poorest 84.7% of adults combined.](docs/images/wealth-atlas-en.png)](https://www.disparityproject.org/s/1.en.wid-9ac78ed66f3e9951.WO._.2024.top01)

**Start with one comparison.** The World Inequality Database’s (WID) 2024 world estimate puts the wealth of the richest 0.1% on par with the combined net wealth of the poorest 84.7% of adults, about 4.65 billion people. The percentage counts adults, and WID flags the underlying observation as imputed to fill a gap in the source data. Open the example and change the territory or year to see how the comparison moves. [Open the versioned example](https://www.disparityproject.org/s/1.en.wid-9ac78ed66f3e9951.WO._.2024.top01)

## Contribute

**Help make the atlas more complete, easier to use and easier to verify.** A source link, a screenshot or a question is enough to start. Issues and pull requests are welcome in English or Italian.

| I want to… | A useful first contribution |
| --- | --- |
| **Improve a dataset** | Check one figure against its original publication. Include the atlas link, year, unit and source table or series. A missing-data case or a clearer methodology note helps too. [Report a data issue](https://github.com/f-gonzo/disparity/issues/new?template=data.yml) |
| **Add a country** | Pick wealth, housing or both. Share a candidate source, its years, the population or market it covers and any known gaps. [Propose country coverage](https://github.com/f-gonzo/disparity/issues/new?template=country.yml) |
| **Improve the interface** | Pick one screen or interaction. Show what gets in the way on a phone, with a keyboard or in a particular language. A sketch or before-and-after example is welcome. [Suggest a UI improvement](https://github.com/f-gonzo/disparity/issues/new?template=interface.yml) |
| **Suggest a feature** | Describe what a reader should be able to do. A classroom use case, a research question or a sharing workflow makes a good starting point. [Propose a feature](https://github.com/f-gonzo/disparity/issues/new?template=proposal.yml) |

[Browse open issues](https://github.com/f-gonzo/disparity/issues) · [Contribution guide](CONTRIBUTING.md) · [Community guidelines](CODE_OF_CONDUCT.md)

## Explore Disparity

| Feature | What you can do |
| --- | --- |
| [**Wealth atlas**](https://www.disparityproject.org/) | Explore 35 countries and the global aggregate. Switch between the richest 0.1% and 1%, read the distribution and ranking, move through time, or follow the guided world tour. |
| [**Housing affordability**](https://www.disparityproject.org/housing) | Compare rent as a share of gross pay and purchase prices in annual salaries. Switch maps from the atlas or open the country analysis for historical charts, data tables and sources. Coverage includes Italy, Ireland, the UK, the US and Canada, with observations spanning 2015–2025 where available. |
| [**Billionaire directory**](https://www.disparityproject.org/billionaires) | Search 4,119 entries in Gapminder’s 2025 archive. Compare individual fortunes with the combined net wealth at the bottom of the distribution and inspect separately dated estimates for featured profiles. |
| [**Shareable comparisons**](https://www.disparityproject.org/s/1.en.wid-9ac78ed66f3e9951.WO._.2024.top01) | Share a wealth view tied to a dataset revision, download a PNG for a story, feed or wide card, or make a 15-second MP4. |

[![Housing atlas in Italian showing Italy’s 2025 rent as a share of gross pay.](docs/images/housing-atlas.jpg)](https://www.disparityproject.org/#housing?country=IT&year=2025)

The interface is available in 27 languages.

## Data and methodology

- **Wealth.** WID measures net personal wealth as assets minus debts for adults aged 20 and over. The atlas adds wealth from the bottom of the distribution, including negative values, and estimates where the sum reaches the selected benchmark. The world aggregate uses purchasing power parity. [Wealth data and calculations](docs/sources.md#wealth-distribution)
- **Housing.** Rent burden is monthly rent divided by average gross monthly pay. The purchase indicator divides the observed price or entry-level reference by average gross annual pay. Definitions and market coverage vary, so use within-country trends to interpret changes. [Housing sources and caveats](docs/sources.md#housing-affordability)
- **Fortunes.** Gapminder’s archive and the featured profiles use different dates and dollar bases. Individual comparisons use WID wealth at market exchange rates. [Directory sources](docs/sources.md#billionaire-directory) · [Featured estimates](docs/sources.md#billionaire-profiles-and-cumulative-wealth-equivalence)

The [source inventory](docs/sources.md) records series, definitions, transformations and reuse terms. The [weekly WID workflow](.github/workflows/update-wid.yml) stages updates for review. Published revisions are retained so existing wealth links keep their original figures.

## Technology

| Area | Stack |
| --- | --- |
| Web app | Next.js 16 App Router, React 19, TypeScript, CSS Modules and Node.js 24 |
| Maps | Three.js, React Three Fiber, TopoJSON and Natural Earth boundaries via world-atlas |
| Images and video | Canvas and `@napi-rs/canvas` for artwork, Mediabunny for browser encoding and FFmpeg for the server video fallback |
| Data | Versioned JSON, Python import tools and SEC EDGAR for live filings |
| Quality and delivery | pnpm, ESLint, Node and Python test runners, Playwright, GitHub Actions and Vercel |

## Run locally

Use Node.js 24 and pnpm 10.32.1.

```sh
git clone https://github.com/f-gonzo/disparity.git
cd disparity
npm install --global pnpm@10.32.1
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The atlases and directory read data from the repository and work without credentials. [.env.example](.env.example) lists optional settings for the canonical origin, SEC requests and consent-based analytics.

```sh
pnpm lint
pnpm typecheck
pnpm test
```

See the [contribution guide](CONTRIBUTING.md#checks) for importer tests and browser checks, and the [QA workflow](docs/qa.md) for reviewing data, calculations, translations and UI.

<details>
<summary>Repository map</summary>

| Path | What’s there |
| --- | --- |
| [`src/app/`](src/app) | Localized pages, API routes and permanent share pages |
| [`src/components/`](src/components) | Atlases, housing analysis, profiles and the sharing interface |
| [`src/lib/`](src/lib) | Calculations, loaders, localization and export rendering |
| [`data/`](data) · [`scripts/`](scripts) | Data snapshots and import tools |
| [`tests/`](tests) · [`.github/workflows/`](.github/workflows) | App tests, CI and data refresh |

</details>

## License

Disparity’s original application code is available under the [MIT License](LICENSE). Third-party datasets, maps and portraits retain their own attribution and reuse terms. [Source inventory](docs/sources.md)
