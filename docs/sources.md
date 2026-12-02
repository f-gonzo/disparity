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

## Housing affordability

The [housing snapshot](../data/housing/affordability.json) uses annual observations from 2015 through 2025 in current local currency. It has separate coverage from the wealth atlas. Divide monthly rent by the average gross annual wage divided by 12, and divide the purchase price or reference price by the average gross annual wage. Changes in rent burden are in percentage points. Rent changes in local currency and percentages are nominal. Changes in the purchase ratio are in annual salaries. Both endpoints must be present in the same source series. If the year ten years earlier is missing, the interface labels that gap and shows a nine-year change when those observations exist. In the 2025 Italian purchase analysis the available comparison is 2016.

| Territory and series | Extraction |
| --- | --- |
| All territories · gross wage | [OECD Average annual wages](https://www.oecd.org/en/data/indicators/average-annual-wages.html), SDMX exports for [Europe](https://sdmx.oecd.org/public/rest/v1/data/OECD.ELS.SAE,DSD_EARNINGS@AV_AN_WAGE,1.0/GBR+ITA+IRL..EUR+GBP..V..?startPeriod=2015&endPeriod=2025&format=csvfile) and [North America](https://sdmx.oecd.org/public/rest/v1/data/OECD.ELS.SAE,DSD_EARNINGS@AV_AN_WAGE,1.0/USA+CAN..USD+CAD..V..?startPeriod=2015&endPeriod=2025&format=csvfile), accessed 2 December 2026. Gross annual pay per full-time-equivalent employee (WG, A, V) in local currency at current prices. |
| Italy · rent | Istat Household Budget Survey, monthly spending on rent among households that pay rent for their main residence. Use the annual releases for [2015](https://www.istat.it/it/files/2016/07/Spese-famiglie-2015.pdf#page=6), [2016](https://www.istat.it/wp-content/uploads/2017/07/CS_Spese-per-consumi-2016.pdf#page=7), [2017](https://www.istat.it/it/files/2018/12/Asi-2018.pdf#page=360), [2018](https://www.istat.it/wp-content/uploads/2019/06/Spese-delle-famiglie-Anno-2018_rev.pdf#page=7), [2019](https://www.istat.it/storage/ASI/2020/Asi_2020.pdf#page=387), [2020](https://www.istat.it/it/files/2021/06/REPORT_CONSUMI_FAMIGLIE_2020.pdf#page=7), [2021](https://www.istat.it/storage/ASI/2022/ASI_2022.pdf#page=428), [2022](https://www.istat.it/it/files/2023/10/REPORT_CONSUMI_2022.pdf#page=8), [2023–2024](https://www.istat.it/wp-content/uploads/2026/11/ASI-2026.pdf#page=28) and [2025](https://www.istat.it/comunicato-stampa/spese-per-consumi-delle-famiglie-anno-2025/). |
| Italy · first home | [Consiglio Nazionale del Notariato, Dati Statistici Notarili 2016–2025, Table 66](https://dsn.notariato.it/dsn/contenuti/dettagli-materiali/2016-2025/Tabelle/valori-economici/dettagli-materiali-tabella66.html). Sum the declared values for the rows “Prima casa tra privati” and “Prima casa da impresa” and divide by their combined transaction count. The tax-relief categories define coverage, including transfers of fractional ownership. The [series starts in 2016](https://dsn.notariato.it/dsn/contenuti/nota-metodologica.html). |
| UK · rent | [ONS Price Index of Private Rents, monthly price statistics](https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/priceindexofprivaterentsukmonthlypricestatistics), 18 November 2026 edition, Table 1, United Kingdom, area K02000001, Rental price. Mean of 12 monthly levels, new and existing private tenancies. |
| Great Britain · first home | [HM Land Registry UK House Price Index](https://www.gov.uk/government/statistical-data-sets/uk-house-price-index-data-downloads-september-2026), September 2026 edition, first-time buyer CSV, area K03000001, First_Time_Buyer_Average_Price. Mean of 12 monthly prices. The series covers Great Britain. The wage denominator covers the United Kingdom. Land Registry reports a [calculation error in its figures by buyer status prior to January 2026](https://www.gov.uk/government/statistics/uk-house-price-index-for-september-2026/uk-house-price-index-summary-september-2026#buyer-status-for-great-britain) and advises caution when comparing across that date. The [ONS weights notice](https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/ukhousepriceindexannualweights) identifies a historical misallocation of non-mortgage transactions. Treat the first-time buyer price levels and derived ratios as provisional. |
| Ireland · rent | [RTB / ESRI Rent Index](https://rtb.ie/data-insights/rtb-research-reports/rtb-esri-rent-index/), Q1 2026 New Tenancies workbook, Table 1, national standardised average rent in new private tenancies. Mean of four quarterly levels. |
| Ireland · first home | [CSO Ireland HPM03](https://data.cso.ie/table/HPM03), November 2026 snapshot. Select all regions and dwelling statuses, executed transactions, buyer type 02 (first-time buyer owner-occupier). Weight each monthly mean sale price (HPM03C03) by monthly sales volume (HPM03C01). |
| United States · rent | [U.S. Census Bureau American Community Survey 1-year Summary Files](https://www.census.gov/programs-surveys/acs/data/summary-file.html), national estimate. Divide aggregate monthly gross rent (B25065, line 1) by the number of rented homes paying cash rent (B25063, line 2). Gross rent includes separately paid utilities and fuels. The Census Bureau [omitted the standard 2020 ACS 1-year estimates](https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2020.html). |
| United States · entry-level price | [Zillow Research ZHVI, Bottom Tier](https://www.zillow.com/research/data/), [smoothed and seasonally adjusted monthly series](https://files.zillowstatic.com/research/public_csvs/zhvi/Metro_zhvi_uc_sfrcondo_tier_0.0_0.33_sm_sa_month.csv), national rows, accessed 2 December 2026. Mean of the 12 monthly estimates of typical home value within approximately the 5th to 35th percentiles. The estimates cover the lower-price market and serve as an entry-level reference. |
| Canada · rent | [CMHC Rental Market Survey, Canada historical table](https://www03.cmhc-schl.gc.ca/hmip-pimh/en/TableMapChart/TableMatchingCriteria?GeographyType=Country&GeographyId=1&CategoryLevel1=Primary%20Rental%20Market&CategoryLevel2=Average%20Rent%20%28%24%29&ColumnField=2&RowField=TIMESERIES). Select October and Total across bedroom counts. The survey covers privately initiated purpose-built rental properties with at least three units in eligible urban areas. The average includes both occupied rents and asking rents for vacant units. |
| Canada · entry-level price | [CMHC Market Absorption Survey](https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data/data-tables/housing-market-data/market-absorption-statistics-canada-provinces-cmas-large-cas), December data, table I5-1 through 2022 and I3-2 from 2023. Take the first price quintile upper limit for new detached and semi-detached dwellings recorded as absorbed in December, CMA Total. This is a threshold for the lower-price new-home market. Geographic coverage follows the census basis used in the publications. The 2025 figures use 2021 boundaries and include six CMAs added in 2023. |

Canadian absorption data for [2015](https://eppd1strscr01.blob.core.windows.net/cmhcprdcontainer/sf/project/archive/housing_markets/housinginformationmonthly/61504_2016_m01.pdf), [2016](https://publications.gc.ca/collections/collection_2017/schl-cmhc/nh12-11/NH12-11-2017-1.pdf#page=143), [2017](https://publications.gc.ca/collections/collection_2018/schl-cmhc/nh12-11/NH12-11-2018-1.pdf#page=150), [2018](https://publications.gc.ca/collections/collection_2019/schl-cmhc/nh12-11/NH12-11-2019-1.pdf#page=146), [2019](https://publications.gc.ca/collections/collection_2020/schl-cmhc/nh12-11/NH12-11-2020-1.pdf#page=155) and [2020](https://publications.gc.ca/collections/collection_2021/schl-cmhc/nh12-11/NH12-11-2021-1.pdf#page=149) come from the January edition published immediately after each reference year. The 2015 file uses 2011 census boundaries. By 2017, the files use 2016 boundaries.

The series cover different rental markets and purchase definitions. Use within-territory trends for interpretation. The purchase ratio expresses the reported price or reference in salary units before buying fees, taxes or financing costs.

Housing sources retain their respective terms. [Istat](https://www.istat.it/note-legali/) and [CSO Ireland](https://www.cso.ie/en/aboutus/whoweare/copyrightpolicy/) provide their statistics under CC BY 4.0. See the [OECD data terms](https://www.oecd.org/en/about/terms-conditions.html), [ONS copyright](https://www.ons.gov.uk/help/copyright), [RTB / ESRI dataset](https://rtb.ie/data-insights/rtb-data-hub/rtb-esri-rent-index-data-set/) and [Notariato reuse terms](https://dsn.notariato.it/dsn/contenuti/pdf/DSN-2023-PDF-Interattivo.pdf#page=4).

Contains HM Land Registry data © Crown copyright and database right 2020. This data is licensed under the Open Government Licence v3.0.

Adapted from Canada Mortgage and Housing Corporation, Rental Market Survey and Market Absorption Survey, 2015–2025. This does not constitute an endorsement by Canada Mortgage and Housing Corporation of this product. [CMHC licence](https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data/cmhc-licence-agreement-use-of-data).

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
