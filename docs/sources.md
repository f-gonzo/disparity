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

## Billionaire profiles and cumulative wealth equivalence

The November 2026 edition uses five individually attributed net-worth estimates from the [Forbes November 2026 snapshot](https://www.forbes.com.au/news/billionaires/top-10-richest-people-in-world/), valued as of 1 November 2026. The displayed monthly change also comes from that article. The figures are an editorial snapshot.

We compare each fortune with the adult wealth distribution in 2024. The [WID bulk exports](https://wid.world/bulk_download/) provide 127 adjacent generalized percentile means (`ahweal992j`), the adult population (`npopul992i`), and market exchange rates (`xlcusx999i`). The global comparison uses `WO-MER`. For each bracket we multiply the per-adult mean by the number of adults in the bracket, then add the result to all lower brackets. Negative means are retained. We interpolate within the crossing bracket using its mean. If the fortune exceeds the final cumulative sum, the app reports that it exceeds the entire territory’s adult net wealth. The output is an estimate grouped by wealth, rather than a count of surveyed individuals. Both vintages are shown. The estimates are compared in USD at market exchange rates without an inflation adjustment.

To reproduce the data, download the official WID files for the 28 country codes and `WO-MER` from the bulk directory, then run:

```sh
python3 scripts/update-equivalence.py --csv-dir /path/to/wid \
  --world-csv /path/to/wid/WID_data_WO-MER.csv --year 2024 \
  --output data/wealth/equivalence-2024.json
```

Fortune links contain the edition, person, locale and territory. Retain the referenced values when adding a new edition.

| Portrait | Attribution and license |
| --- | --- |
| Elon Musk | [Trevor Cokley / U.S. Air Force](https://commons.wikimedia.org/wiki/File:Elon_Musk_April_2022.jpg), public domain |
| Jeff Bezos | [Adrian Cadiz / U.S. Department of Defense](https://commons.wikimedia.org/wiki/File:Jeff_Bezos_2016_(cropped).jpg), public domain |
| Larry Page | [Stansfield PL](https://commons.wikimedia.org/wiki/File:Larry_Page_in_the_European_Parliament,_17.06.2009_(cropped).jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Michael Dell | [Village Global](https://commons.wikimedia.org/wiki/File:Michael_Dell_(52548152888)_(cropped).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Sergey Brin | [Steve Jurvetson](https://commons.wikimedia.org/wiki/File:Sergey_Brin_Ted_2010_(cropped).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

Portraits are resized for delivery and cropped in the interface. The image licenses also cover the corresponding resized files.
