import Icon from '@/components/Icon';
import { translateCopy } from '@/lib/translate';
import LanguageMessages from '@/components/LanguageMessages';
import { getTranslator, messages } from '@/lib/translations';
import Atlas from "@/components/atlas/Atlas";
import DocumentLocale from "@/components/DocumentLocale";
import { getLatestSnapshot } from "@/lib/wealth-data";
import { TERRITORIES, type AtlasTopic, type Locale, type ReportState, type WealthSnapshot } from "@/lib/contracts";
import { leadingBillionaires } from "@/lib/billionaire-directory";

const profiles = Object.fromEntries(TERRITORIES.map(code => [code, leadingBillionaires(code)]));

const methodCopy = {
  en: {
    intro: "The atlas shows each group’s share of total personal net wealth. When assets such as housing, investments and savings are added together, debts are subtracted.",
    points: [
      ["Wealth equivalence", "We add up adults’ net wealth from the poorest until it matches the wealth of the selected top group. Debts count and the crossing within a percentile group is estimated using its average. We multiply that percentage by WID adult population for the same place and year."],
      ["Who’s counted", "The World Inequality Database harmonises estimates for adults aged 20 and over. Wealth is split equally between spouses."],
      ["How to read the shares", "The top 1% includes the top 0.1%. The three groups in the breakdown leave no overlap. A negative share means that the group’s debts exceed its assets in total."],
      ["When the numbers change", "The map uses annual WID estimates and each comparison uses the same year. WID may estimate missing series, and Disparity labels those estimates when the source identifies them."],
    ],
    sources: "Read the WID methodology",
    project: "See the source inventory",
  },
  it: {
    intro: "L’atlante mostra la quota di ricchezza personale netta di ogni fascia. La ricchezza netta si ottiene sottraendo i debiti dal valore di immobili, investimenti, risparmi e altri beni.",
    points: [
      ["Ricchezza equivalente", "Sommiamo il patrimonio netto degli adulti dai più poveri fino a raggiungere quello della fascia più ricca. Includiamo i debiti e stimiamo il punto di incontro all’interno della fascia usando il suo patrimonio medio. Moltiplichiamo la percentuale per la popolazione adulta WID dello stesso territorio e anno."],
      ["Chi è incluso", "La World Inequality Database armonizza le stime per gli adulti dai 20 anni in su. La ricchezza viene ripartita in parti uguali tra coniugi."],
      ["Come leggere le quote", "Il top 1% comprende il top 0,1%. Le tre fasce della ripartizione sono esclusive. Una quota negativa indica che i debiti complessivi del gruppo superano il valore dei suoi beni."],
      ["Quando cambiano i numeri", "La mappa usa le stime annuali di WID e confronta territori nello stesso anno. WID può stimare i valori mancanti. Disparity li segnala se la fonte li identifica."],
    ],
    sources: "Leggi la metodologia WID",
    project: "Consulta l’inventario delle fonti",
  },
};

export default function Home({ locale, snapshot = getLatestSnapshot(), initialState, initialTopic }: {
  locale: Locale; snapshot?: WealthSnapshot; initialState?: ReportState; initialTopic?: AtlasTopic;
}) {
  const copy = translateCopy(getTranslator(locale), methodCopy.en, methodCopy.it);
  return (
    <LanguageMessages dictionary={messages(locale)}>
      <DocumentLocale locale={locale} />
      <Atlas snapshot={snapshot} locale={locale} initialState={initialState} fromShare={Boolean(initialState)}
        profiles={profiles} initialTopic={initialTopic}
        methodology={(
          <div className="atlas-method">
            <p>{copy.intro}</p>
            <dl>
              {copy.points.map(([term, definition]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{definition}</dd>
                </div>
              ))}
            </dl>
            <div className="methods-links">
              <a href="https://wid.world/methodology/">{copy.sources} <Icon name="arrow-up-right" /></a>
              <a href="https://github.com/f-gonzo/disparity/blob/main/docs/sources.md">{copy.project} <Icon name="arrow-up-right" /></a>
            </div>
          </div>
        )} />
    </LanguageMessages>
  );
}
