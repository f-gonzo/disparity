import Atlas from "@/components/atlas/Atlas";
import DocumentLocale from "@/components/DocumentLocale";
import Filings from "@/components/Filings";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import type { Locale } from "@/lib/contracts";
import { getLatestSnapshot } from "@/lib/wealth-data";

const methodCopy = {
  en: {
    title: "How we measure wealth",
    intro: "The atlas shows each group’s share of total personal net wealth. When assets such as housing, investments and savings are added together, debts are subtracted.",
    points: [
      ["Who’s counted", "The World Inequality Database harmonises estimates for adults aged 20 and over. Wealth is split equally between spouses."],
      ["How to read the shares", "The top 1% includes the top 0.1%. The five groups in the breakdown leave no overlap. A negative share means that the group’s debts exceed its assets in total."],
      ["When the numbers change", "The map uses annual WID estimates and each comparison uses the same year. WID may estimate missing series, and Disparity labels those estimates when the source identifies them."],
    ],
    sources: "Read the WID methodology",
    project: "See the source inventory",
  },
  it: {
    title: "Come misuriamo la ricchezza",
    intro: "L’atlante mostra la quota di ricchezza personale netta di ogni fascia. La ricchezza netta si ottiene sottraendo i debiti dal valore di immobili, investimenti, risparmi e altri beni.",
    points: [
      ["Chi è incluso", "La World Inequality Database armonizza le stime per gli adulti dai 20 anni in su. La ricchezza viene ripartita in parti uguali tra coniugi."],
      ["Come leggere le quote", "Il top 1% comprende il top 0,1%. Le cinque fasce della ripartizione sono esclusive. Una quota negativa indica che i debiti complessivi del gruppo superano il valore dei suoi beni."],
      ["Quando cambiano i numeri", "La mappa usa le stime annuali di WID e confronta territori nello stesso anno. WID può stimare i valori mancanti. Disparity li segnala se la fonte li identifica."],
    ],
    sources: "Leggi la metodologia WID",
    project: "Consulta l’inventario delle fonti",
  },
};

export default function Home({ locale }: { locale: Locale }) {
  const copy = methodCopy[locale];
  return (
    <>
      <DocumentLocale locale={locale} />
      <a className="skip-link" href="#main-content">{locale === "it" ? "Vai all’atlante" : "Skip to the atlas"}</a>
      <SiteHeader locale={locale} />
      <main id="main-content" lang={locale}>
        <Atlas snapshot={getLatestSnapshot()} locale={locale} />
        <Filings locale={locale} />
        <section className="methods-section" id="methodology" aria-labelledby="methodology-title">
          <div className="site-width methods-grid">
            <div className="methods-intro">
              <h2 id="methodology-title">{copy.title}</h2>
              <p>{copy.intro}</p>
            </div>
            <div className="methods-detail">
              <dl>
                {copy.points.map(([term, definition]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{definition}</dd>
                  </div>
                ))}
              </dl>
              <div className="methods-links">
                <a href="https://wid.world/methodology/">{copy.sources} <span aria-hidden="true">↗</span></a>
                <a href="https://github.com/f-gonzo/disparity/blob/main/docs/sources.md">{copy.project} <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
