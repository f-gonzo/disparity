# Disparity

**Un progetto politico, aperto e apartitico sulla disuguaglianza di ricchezza.**

Quanti adulti, partendo da chi ha meno, dovrebbero sommare il proprio patrimonio netto per raggiungere quello dello 0,1% più ricco? Come cambia la risposta da un paese all’altro o nel tempo?

Disparity vuole riportare la distribuzione della ricchezza al centro del dibattito pubblico. Quando la ricchezza si concentra, per chi parte con poco può diventare più difficile comprare casa, accedere al capitale o costruirsi un patrimonio. Usiamo dati pubblici e verificabili per capire chi beneficia delle regole attuali e quali riforme potrebbero rendere il capitalismo più equo.

L’atlante open source è il nostro primo passo. Chiunque può verificare un confronto, mettere in discussione una stima, proporre una fonte migliore o trovare un modo più chiaro per spiegare i dati.

[Leggi il Manifesto](https://disparity-eight.vercel.app/it/about) · [Esplora l’atlante](https://disparity-eight.vercel.app/it) · [Consulta l’archivio dei miliardari](https://disparity-eight.vercel.app/it/billionaires) · [Contribuisci](#contribuisci) · [Read in English](README.md)

[![Mondo, 2024. Lo 0,1% più ricco deteneva lo stesso patrimonio netto dell’84,7% degli adulti più poveri messi insieme, secondo una stima imputata da WID.](docs/images/wealth-atlas-it.png)](https://disparity-eight.vercel.app/s/1.it.wid-9ac78ed66f3e9951.WO._.2024.top01)

**Prova un confronto.** Nella stima mondiale del 2024, lo 0,1% più ricco deteneva lo stesso patrimonio netto dell’84,7% degli adulti più poveri messi insieme, circa 4,65 miliardi di persone. WID segnala che il dato di partenza è stato stimato per colmare una lacuna nei dati di origine. Apri l’esempio, scegli un paese o cambia anno e osserva come cambia il confronto. [Apri la vista del 2024 con i dati originali del confronto](https://disparity-eight.vercel.app/s/1.it.wid-9ac78ed66f3e9951.WO._.2024.top01)

## Cosa puoi esplorare

| Dove | Cosa puoi fare |
| --- | --- |
| [Atlante della ricchezza](https://disparity-eight.vercel.app/it) | Esplora il mondo e 35 paesi. Passa dallo 0,1% all’1% più ricco, apri la cronologia o guarda come si distribuisce la ricchezza tra le fasce. |
| [Archivio dei miliardari](https://disparity-eight.vercel.app/it/billionaires) | Cerca tra le 4.119 voci dell’archivio Gapminder 2025 e confronta i singoli patrimoni con quelli degli adulti più poveri messi insieme. I profili in evidenza usano stime datate con fonti distinte. |
| **Condivisione** | Copia un link legato alla versione dei dati, scarica un PNG o crea un breve MP4 animato dall’atlante. |

## Come leggere i numeri

- **Il patrimonio netto** è il valore dei beni meno i debiti. La serie WID riguarda gli adulti dai 20 anni in su e ripartisce il patrimonio in parti uguali tra i partner.
- **L’84,7% è una quota di adulti.** Sommiamo il patrimonio netto stimato delle fasce, partendo dalla più povera e includendo i valori negativi, fino a raggiungere il patrimonio della fascia più ricca o della persona scelta. Il punto di incontro è stimato all’interno di una fascia di percentili.
- **Contano sia le date sia il modo in cui si esprimono i valori monetari.** L’atlante mondiale usa la serie WID a parità di potere d’acquisto. I confronti con i singoli patrimoni usano i tassi di cambio di mercato. Le stime in evidenza e l’archivio Gapminder hanno date e basi in dollari diverse.

L’inventario documenta copertura, calcoli, aggiornamenti e condizioni di riuso di dati, mappe e ritratti. [Dati e metodologia, in inglese](docs/sources.md)

## Contribuisci

Parti da un confronto che ti ha sorpreso, da una fonte che puoi verificare o da un punto dell’atlante che ti ha messo in difficoltà. Puoi aprire una issue in italiano o inglese, anche se non hai mai aperto una pull request.

| Se vuoi… | Un primo contributo concreto |
| --- | --- |
| **Verificare un dato o aggiungere una fonte** | Invia il link alla vista, il dato che vuoi verificare e la fonte o il calcolo con cui l’hai controllato. |
| **Rendere un risultato più comprensibile** | Condividi una bozza, un esempio da una lezione o da un articolo, oppure indica il punto in cui un grafico, un’etichetta o una didascalia ti ha confuso. |
| **Rivedere una traduzione o migliorare l’accessibilità** | Scegli una schermata. Indica la lingua o il browser, il testo o l’interazione che crea difficoltà e cosa ti aiuterebbe. |
| **Migliorare il codice** | Parti da una piccola issue o segnala un problema riproducibile. Per una modifica più ampia, apri una proposta da discutere insieme. |

[Apri una issue](https://github.com/f-gonzo/disparity/issues/new/choose) · [Vedi le issue aperte](https://github.com/f-gonzo/disparity/issues) · [Guida ai contributi](CONTRIBUTING.md) · [Linee guida della community](CODE_OF_CONDUCT.md)

### Cosa possiamo costruire insieme

- **Più copertura.** Quali paesi o serie storiche possiamo aggiungere con definizioni comparabili e condizioni di riuso chiare?
- **Verifiche più facili.** Quali dettagli sulle fonti o passaggi del calcolo dovrebbero essere consultabili direttamente da un grafico o da un’immagine condivisa?
- **Più modi di usare l’atlante.** Cosa renderebbe più semplice consultarlo da tastiera, usarlo in classe o citarlo in un articolo?

Sono punti di partenza per la discussione. Racconta quale domanda affronteresti, a chi sarebbe utile e quale piccolo cambiamento potremmo provare. [Proponi un’idea](https://github.com/f-gonzo/disparity/issues/new?template=proposal.yml)

## Avvio in locale

Servono Node.js 24 e pnpm 10.32.1.

```sh
git clone https://github.com/f-gonzo/disparity.git
cd disparity
npm install --global pnpm@10.32.1
pnpm install --frozen-lockfile
pnpm dev
```

Apri [localhost:3000](http://localhost:3000). L’atlante e l’archivio usano i dati già inclusi nel repository e funzionano senza credenziali. Il pannello delle comunicazioni societarie consulta SEC EDGAR dal server e può usare le comunicazioni archiviate. Le variabili facoltative sono indicate in [.env.example](.env.example).

| Percorso | Contenuto |
| --- | --- |
| [`src/app/`](src/app) e [`src/components/`](src/components) | Route Next.js, atlante, archivio e interfaccia di condivisione |
| [`src/lib/`](src/lib) | Calcoli, caricamento dei dati, traduzioni e generazione degli export |
| [`data/`](data) e [`scripts/`](scripts) | Dataset versionati, riferimenti alle fonti e strumenti di importazione |
| [`tests/`](tests) e [`.github/workflows/`](.github/workflows) | Test, integrazione continua e aggiornamento dei dati WID |

Esegui `pnpm lint`, `pnpm typecheck` e `pnpm test` prima di inviare una modifica al codice. La guida riporta anche i controlli Python, quelli nel browser e quelli di produzione. [Controlli di sviluppo](CONTRIBUTING.md#checks)

## Licenza

Il codice originale dell’applicazione è disponibile con [licenza MIT](LICENSE). Dati, mappe e immagini di terze parti mantengono le proprie condizioni di riuso e attribuzione. [Inventario delle fonti](docs/sources.md)
