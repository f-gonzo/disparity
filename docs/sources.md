# Data provenance

## Wealth distribution

The atlas uses the [World Inequality Database](https://wid.world/data/) series `shweal992j`, the share of net personal wealth among adults aged 20 and over with wealth split equally between partners. Net wealth is assets minus liabilities. The world estimate is the WID purchasing power parity aggregate (`WO-PPP`). Local shares and global shares use their respective territory's total wealth as denominator.

The original percentile series are `p99.9p100`, `p99p100`, `p90p100`, and `p0p50`. The three non-overlapping middle brackets are calculated by subtraction. Negative net wealth shares are retained. Missing values remain empty, and the app identifies observations tagged as imputed under WID distributed-wealth grade 0. [WID methodology](https://wid.world/methodology/) · [WID data quality](https://wid.world/data-quality/)

The initial snapshot includes 1,665 territory-year observations. Each has all four source shares and all 29 territories have annual coverage from 1980 through 2024. Earlier years are available at the intervals WID publishes.

| First available year | Territories |
| --- | --- |
| 1800 | France and Sweden |
| 1820 | World, United States, Denmark, Germany, Italy, Netherlands, and Spain |
| 1923 | Poland |
| 1980 | Austria, Belgium, Bulgaria, Croatia, Cyprus, Czechia, Estonia, Finland, Greece, Hungary, Ireland, Latvia, Lithuania, Luxembourg, Malta, Portugal, Romania, Slovakia, and Slovenia |

`python3 scripts/update-wid.py` downloads the official bulk CSVs, validates the rows and appends a content-addressed snapshot when the four selected series change. `--csv-dir` reuses official `WID_data_{code}.csv` files already downloaded. Keep prior revisions in the archive so existing links resolve to the original values. When the weekly workflow finds a change, it updates `automation/wid-data` and adds a link to open or review the pull request in the run summary.

Source attribution applies to the published figures and social exports. The repository's MIT license covers its original code. WID source materials retain their respective terms, and the [World Inequality Report 2026](https://wir2026.wid.world/methodology/) identifies its report content as CC BY-NC-SA 4.0. Disparity republishes a small subset of the WID numerical series for non-commercial use.

## U.S. securities filings

The feed reads Form 4 and amendments for Amazon, Meta and Nvidia from [SEC EDGAR](https://www.sec.gov/search-filings/edgar-application-programming-interfaces). It reports filed Table I non-derivative transaction quantities, or links to the filing when transaction details are unavailable. The date shown is the filing date. The amounts describe filed transactions, and the feed serves the last verified filings when EDGAR is unavailable.

EDGAR public filing content is [free to access and reuse](https://www.sec.gov/about/webmaster-frequently-asked-questions). Set `SEC_USER_AGENT` to the project name and a monitored contact email in Vercel, following the [SEC fair access guidance](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data).
