# Data provenance

## Wealth distribution

The atlas uses the [World Inequality Database](https://wid.world/data/) series `shweal992j`, the share of net personal wealth among adults aged 20 and over with wealth split equally between partners. Net wealth is assets minus liabilities. The world estimate is the WID purchasing power parity aggregate (`WO-PPP`). Local shares and global shares use their respective territory's total wealth as denominator.

The original percentile series are `p99.9p100`, `p99p100`, `p90p100`, and `p0p50`. The three non-overlapping middle brackets are calculated by subtraction. Negative net wealth shares are retained. Missing values remain empty, and the app identifies observations tagged as imputed under WID distributed-wealth grade 0. [WID methodology](https://wid.world/methodology/) · [WID data quality](https://wid.world/data-quality/)

The current snapshot includes 2,120 annual observations for the world and 35 countries. Coverage includes the US, Canada, the EU, the United Kingdom, Switzerland, Norway, Iceland, Australia and New Zealand. We use the WID adult population series `npopul992i` for the same territory and year to estimate how many adults are in each group. The data are annual from 1980 through 2024, with earlier estimates at the intervals WID publishes. Two early UK observations have incomplete source shares. Shared views retain their pinned figures.

| First available year | Territories |
| --- | --- |
| 1800 | France and Sweden |
| 1820 | World, Australia, Canada, Denmark, Germany, Italy, Netherlands, New Zealand, Norway, Spain, United Kingdom and United States |
| 1923 | Poland |
| 1980 | Austria, Belgium, Bulgaria, Croatia, Cyprus, Czechia, Estonia, Finland, Greece, Hungary, Iceland, Ireland, Latvia, Lithuania, Luxembourg, Malta, Portugal, Romania, Slovakia, Slovenia and Switzerland |

`python3 scripts/update-wid.py` downloads the official bulk CSVs, validates the rows and appends a content-addressed snapshot when the selected series or derived estimates change. `--csv-dir` reuses official `WID_data_{code}.csv` files already downloaded. Keep prior revisions in the archive so existing links resolve to the original values. When the weekly workflow finds a change, it updates `automation/wid-data` and adds a link to open or review the pull request in the run summary.

Source attribution applies to the published figures and social exports. The repository's MIT license covers its original code. WID source materials retain their respective terms, and the [World Inequality Report 2026](https://wir2026.wid.world/methodology/) identifies its report content as CC BY-NC-SA 4.0. Disparity republishes a small subset of the WID numerical series for non-commercial use.

The map uses [Natural Earth 1:50m country boundaries](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/) via [world-atlas](https://github.com/topojson/world-atlas). Share artwork uses the 1:110m boundaries from the same package, with 1:50m shapes for Cyprus, Luxembourg and Malta. The header GitHub mark is from [Primer Octicons](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg).

## U.S. securities filings

The feed reads Form 4 and amendments for Amazon, Meta and Nvidia from [SEC EDGAR](https://www.sec.gov/search-filings/edgar-application-programming-interfaces). It reports filed Table I non-derivative transaction quantities, or links to the filing when transaction details are unavailable. The date shown is the filing date. The amounts describe filed transactions, and the feed serves the last verified filings when EDGAR is unavailable.

EDGAR public filing content is [free to access and reuse](https://www.sec.gov/about/webmaster-frequently-asked-questions). Set `SEC_USER_AGENT` to the project name and a monitored contact email in Vercel, following the [SEC fair access guidance](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data).

## Billionaire profiles and cumulative wealth equivalence

The November 2026 edition uses five individually attributed net-worth estimates from the [Forbes November 2026 snapshot](https://www.forbes.com.au/news/billionaires/top-10-richest-people-in-world/), valued as of 1 November 2026. The displayed monthly change also comes from that article. The figures are an editorial snapshot.

We compare each fortune with the adult wealth distribution in 2024. The [WID bulk exports](https://wid.world/bulk_download/) provide 127 adjacent generalized percentile means (`ahweal992j`), the adult population (`npopul992i`), and market exchange rates (`xlcusx999i`). The global comparison uses `WO-MER`. For each bracket we multiply the per-adult mean by the number of adults in the bracket, then add the result to all lower brackets. Negative means are retained. We interpolate within the crossing bracket using its mean. If the fortune exceeds the final cumulative sum, the app reports that it exceeds the entire territory’s adult net wealth. The output is an estimate grouped by wealth, rather than a count of surveyed individuals. Both vintages are shown. The estimates are compared in USD at market exchange rates without an inflation adjustment.

To reproduce the data, download the official WID files for the 35 country codes and `WO-MER` from the bulk directory, then run:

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

## Billionaire directory

The directory includes all 4,119 records in the 2025 slice of [Gapminder’s Billionaires Dataset](https://www.gapminder.org/data/documentation/billionaires-dataset/), compiled from Forbes and Hurun. The `worth` field is in millions of constant 2021 US dollars. The archive preserves Gapminder’s listed people and family groupings. Disparity ranks entries by the published value, with shared ranks for equal values, and displays the publisher’s country and source of wealth where available. This archive and the 1 November 2026 editorial comparison use different reference dates and dollar bases.

Input files `ddf--entities--person.csv` and `ddf--datapoints--worth--by--person--time.csv` come from [the Open Numbers source revision](https://github.com/open-numbers/ddf--gapminder--billionaires/tree/23e1da4141d07d21ae24565d2d992a6e8eabd087). Open Numbers publishes its datasets under [CC BY 4.0](https://open-numbers.github.io/). Run `python3 scripts/import-billionaire-directory.py --check /path/to/csvs` to compare the published directory with those files. Omit `--check` to regenerate the directory.

Additional photographs in the directory are resized and displayed in monochrome, with the following attribution.

| Portrait | Attribution and license |
| --- | --- |
| Mark Zuckerberg | [Anthony Quintano](https://commons.wikimedia.org/wiki/File:Mark_Zuckerberg_2019_(cropped).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Larry Ellison | [Oracle PR / Hartmann Studios](https://commons.wikimedia.org/wiki/File:Larry_Ellison_2016.png), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Bernard Arnault | [Jérémy Barande / École polytechnique Université Paris-Saclay](https://commons.wikimedia.org/wiki/File:Bernard_Arnault_(2)_-_2017_(cropped).jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| Warren Buffett | [U.S. International Trade Administration](https://commons.wikimedia.org/wiki/File:Warren_Buffett_at_the_2015_SelectUSA_Investment_Summit_(cropped).jpg), public domain |
| Steve Ballmer | [Eric Garcetti](https://commons.wikimedia.org/wiki/File:Steve_Ballmer_2014.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Bill Gates | [Simon Dawson / No. 10 Downing Street](https://commons.wikimedia.org/wiki/File:Bill_Gates_in_2023_MSC_summit_(52695822752)_(cropped).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

The full directory is searched for matching human biographies with an explicit Wikidata portrait. The [portrait manifest](../data/billionaires/portraits.json) records the source file, license, creator and Wikidata identifier for each new image sourced from [Wikimedia Commons](https://commons.wikimedia.org/). Candidates can be refreshed with `python3 scripts/find-billionaire-portraits.py /tmp/disparity-portrait-candidates.json`. Verify the person and file against the archive entry, check the reuse terms on Commons, and add the JPG under `public/portraits/archive/` together with the manifest entry. Directory profiles link to the original image and license. When a profile has no portrait, its source panel includes a Commons search.

The [company control records](../data/billionaires/company-control.json) cite issuer disclosures and their dates. Profile cards distinguish voting control held individually or jointly, through a family group, or via affiliated entities. Gapminder's company field describes an association with the source of wealth.

The lead scan effect uses the existing Trevor Cokley photograph listed above. Barlow Condensed is provided under the [SIL Open Font License](../public/fonts/barlow-condensed-OFL.txt).

## Equivalent wealth in the atlas

For each territory and year, multiply the population mean of net wealth by the selected top group’s WID wealth share. The result is that group’s aggregate wealth divided by total adult population. Compute the running sum of `ahweal992j` group averages weighted by percentile width, from the lowest group up. The first group where that sum reaches the target gives the crossing. Inside that group the threshold is interpolated using its average. This preserves negative wealth and uses the same WID population and currency basis throughout. The global atlas uses WID’s PPP series and the personal-fortune comparison uses market exchange rates. If the lower group reaches into the top group, the atlas labels the overlap.

Personal comparisons for Gapminder directory profiles rescale the 2025 source estimates from constant 2021 dollars to 2024 dollars using the average annual US CPI-U ratio of 313.689 to 270.970, then compare them with the archived 2024 WID distribution. The [Bureau of Labor Statistics CPI-U tables](https://www.bls.gov/cpi/tables/supplemental-files/historical-cpi-u-202412.pdf) and [constant-dollar method](https://www.bls.gov/cpi/factsheets/purchasing-power-constant-dollars.htm) document the conversion. Business, industry and country come from the Gapminder entity file. Dated Forbes estimates are linked where a corresponding November 2026 profile is available.
