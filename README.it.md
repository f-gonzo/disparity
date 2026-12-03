# Disparity

**Un atlante open source della disuguaglianza di ricchezza e del costo dell’abitare.**

[![CI](https://github.com/f-gonzo/disparity/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/f-gonzo/disparity/actions/workflows/ci.yml) [![Licenza MIT](https://img.shields.io/badge/license-MIT-333333.svg)](LICENSE)

[Esplora l’atlante](https://www.disparityproject.org/it) · [Costo dell’abitare](https://www.disparityproject.org/it/housing) · [Manifesto](https://www.disparityproject.org/it/about) · [Contribuisci](#contribuisci) · [Read in English](README.md)

Quanti adulti, partendo da chi ha meno, dovrebbero sommare il proprio patrimonio netto per raggiungere quello dello 0,1% più ricco? Quanto pesa l’affitto sullo stipendio medio, e come è cambiato nel tempo?

Disparity è un progetto politico apartitico che usa dati verificabili pubblicamente per riportare la distribuzione della ricchezza al centro del dibattito. Con l’atlante vogliamo esplorare come la concentrazione della ricchezza incida sull’accesso alla casa e al capitale, mettendo a disposizione dati che chiunque può verificare e migliorare.

[![Stima mondiale WID per il 2024. Lo 0,1% più ricco deteneva lo stesso patrimonio netto dell’84,7% degli adulti più poveri messi insieme.](docs/images/wealth-atlas-it.png)](https://www.disparityproject.org/s/1.it.wid-9ac78ed66f3e9951.WO._.2024.top01)

**Parti da un confronto.** Secondo la stima mondiale della World Inequality Database (WID) per il 2024, lo 0,1% più ricco deteneva lo stesso patrimonio netto dell’84,7% degli adulti più poveri messi insieme, circa 4,65 miliardi di persone. La percentuale si riferisce agli adulti e WID segnala che il dato di partenza è stato stimato per colmare una lacuna. Apri l’esempio e cambia territorio o anno per vedere come varia il confronto. [Apri l’esempio con i dati originali](https://www.disparityproject.org/s/1.it.wid-9ac78ed66f3e9951.WO._.2024.top01)

## Contribuisci

**Aiutaci a rendere l’atlante più completo, più facile da usare e da verificare.** Per cominciare basta il link a una fonte, una schermata o una domanda. Puoi aprire issue e pull request in italiano o in inglese.

| Voglio… | Un primo contributo concreto |
| --- | --- |
| **Migliorare un dataset** | Verifica un valore nella pubblicazione originale. Indica il link alla vista, l’anno, l’unità e la tabella o la serie di origine. È utile anche segnalare un dato mancante o chiarire un punto della metodologia. [Segnala un problema nei dati](https://github.com/f-gonzo/disparity/issues/new?template=data.yml) |
| **Aggiungere un paese** | Indica se ti interessa la ricchezza, l’abitare o entrambi. Condividi una possibile fonte, gli anni disponibili, la popolazione o il mercato rappresentato e le lacune che conosci. [Proponi un paese](https://github.com/f-gonzo/disparity/issues/new?template=country.yml) |
| **Migliorare l’interfaccia** | Scegli una schermata o un’interazione. Mostra cosa crea difficoltà su un telefono, con la tastiera o in una certa lingua. Puoi includere uno schizzo o un esempio prima e dopo. [Suggerisci una modifica all’interfaccia](https://github.com/f-gonzo/disparity/issues/new?template=interface.yml) |
| **Suggerire una funzione** | Racconta cosa vorresti poter fare. Puoi partire da una lezione, una domanda di ricerca o un modo diverso di condividere un risultato. [Proponi una funzione](https://github.com/f-gonzo/disparity/issues/new?template=proposal.yml) |

[Vedi le issue aperte](https://github.com/f-gonzo/disparity/issues) · [Guida ai contributi](CONTRIBUTING.md) · [Linee guida della community](CODE_OF_CONDUCT.md)

## Esplora Disparity

| Funzione | Cosa puoi fare |
| --- | --- |
| [**Atlante della ricchezza**](https://www.disparityproject.org/it) | Esplora 35 paesi e il dato mondiale. Passa dallo 0,1% all’1% più ricco, consulta la distribuzione e la classifica, scorri la cronologia o segui il tour mondiale. |
| [**Costo dell’abitare**](https://www.disparityproject.org/it/housing) | Guarda quanto pesa l’affitto sullo stipendio lordo e quanti stipendi annui corrispondono al prezzo di acquisto. Cambia mappa nell’atlante o apri l’analisi per paese con serie storiche, tabelle e fonti. La copertura comprende Italia, Irlanda, Regno Unito, Stati Uniti e Canada, con dati dal 2015 al 2025 dove disponibili. |
| [**Archivio dei miliardari**](https://www.disparityproject.org/it/billionaires) | Cerca tra le 4.119 voci dell’archivio Gapminder 2025. Confronta i singoli patrimoni con il patrimonio netto complessivo degli adulti più poveri e consulta le stime datate dei profili in evidenza. |
| [**Condivisione dei confronti**](https://www.disparityproject.org/s/1.it.wid-9ac78ed66f3e9951.WO._.2024.top01) | Condividi una vista legata alla versione dei dati, scarica un PNG in formato storia, feed o scheda orizzontale, oppure crea un MP4 di 15 secondi. |

[![Atlante dell’abitare con l’incidenza dell’affitto sullo stipendio lordo in Italia nel 2025.](docs/images/housing-atlas.jpg)](https://www.disparityproject.org/it#housing?country=IT&year=2025)

L’interfaccia è disponibile in 27 lingue.

## Dati e metodologia

- **Ricchezza.** WID misura il patrimonio personale netto, cioè il valore dei beni meno i debiti, per gli adulti dai 20 anni in su. L’atlante somma i patrimoni a partire dalla fascia più povera, include i valori negativi e stima il punto in cui la somma raggiunge il valore di confronto. L’aggregato mondiale usa la parità di potere d’acquisto. [Serie e calcoli della ricchezza](docs/sources.md#wealth-distribution)
- **Abitare.** L’incidenza dell’affitto si calcola dividendo il canone mensile per lo stipendio lordo medio mensile. Per l’acquisto, il prezzo osservato o il prezzo di riferimento per la fascia economica si divide per lo stipendio lordo medio annuo. Le definizioni e i mercati rilevati variano, perciò l’andamento nel tempo è più informativo all’interno dello stesso paese. [Fonti e limiti dei dati sull’abitare](docs/sources.md#housing-affordability)
- **Patrimoni individuali.** L’archivio Gapminder e i profili in evidenza usano date e basi in dollari diverse. I confronti individuali usano i dati WID ai tassi di cambio di mercato. [Fonti dell’archivio](docs/sources.md#billionaire-directory) · [Stime in evidenza](docs/sources.md#billionaire-profiles-and-cumulative-wealth-equivalence)

L’[inventario delle fonti](docs/sources.md) documenta serie, definizioni, trasformazioni e condizioni di riuso. Il [workflow settimanale WID](.github/workflows/update-wid.yml) prepara gli aggiornamenti per la revisione. Le versioni pubblicate vengono conservate affinché i link alla ricchezza mantengano le cifre originali.

## Tecnologie

| Area | Stack |
| --- | --- |
| Applicazione web | Next.js 16 App Router, React 19, TypeScript, CSS Modules e Node.js 24 |
| Mappe | Three.js, React Three Fiber, TopoJSON e confini Natural Earth tramite world-atlas |
| Immagini e video | Canvas e `@napi-rs/canvas` per la grafica, Mediabunny per la codifica nel browser e FFmpeg per la generazione video lato server |
| Dati | JSON versionati, strumenti di importazione in Python e SEC EDGAR per le comunicazioni societarie |
| Qualità e pubblicazione | pnpm, ESLint, test in Node e Python, Playwright, GitHub Actions e Vercel |

## Avvio in locale

Servono Node.js 24 e pnpm 10.32.1.

```sh
git clone https://github.com/f-gonzo/disparity.git
cd disparity
npm install --global pnpm@10.32.1
pnpm install --frozen-lockfile
pnpm dev
```

Apri [localhost:3000](http://localhost:3000). Gli atlanti e l’archivio leggono i dati dal repository e funzionano senza credenziali. Le impostazioni facoltative per il dominio canonico, le richieste alla SEC e le statistiche di utilizzo soggette a consenso sono in [.env.example](.env.example).

```sh
pnpm lint
pnpm typecheck
pnpm test
```

La [guida ai contributi](CONTRIBUTING.md#checks) riporta i test degli importatori e quelli nel browser. Il [flusso QA](docs/qa.md) descrive come verificare dati, calcoli, traduzioni e interfaccia. Entrambi sono in inglese.

<details>
<summary>Mappa del repository</summary>

| Percorso | Contenuto |
| --- | --- |
| [`src/app/`](src/app) | Pagine localizzate, API e pagine di condivisione permanenti |
| [`src/components/`](src/components) | Atlanti, analisi dell’abitare, profili e interfaccia di condivisione |
| [`src/lib/`](src/lib) | Calcoli, caricamento dei dati, localizzazione e generazione degli export |
| [`data/`](data) · [`scripts/`](scripts) | Versioni dei dati e strumenti di importazione |
| [`tests/`](tests) · [`.github/workflows/`](.github/workflows) | Test, integrazione continua e aggiornamenti dei dati |

</details>

## Licenza

Il codice originale di Disparity è disponibile con [licenza MIT](LICENSE). Dataset, mappe e ritratti di terze parti mantengono le proprie condizioni di riuso e attribuzione. [Inventario delle fonti](docs/sources.md)
