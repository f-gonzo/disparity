import Link from "next/link";
import type { Locale } from "@/lib/contracts";
import { homePath } from "@/lib/site";

export function SiteHeader({ locale, alternateHref }: { locale: Locale; alternateHref?: string }) {
  const italian = locale === "it";
  const home = homePath(locale);
  return (
    <header className="site-header" lang={locale}>
      <div className="site-width header-inner">
        <Link className="wordmark" href={home} aria-label={italian ? "Disparity, pagina iniziale" : "Disparity, home"}>
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          Disparity<span className="brand-dot">.</span>
        </Link>
        <nav aria-label={italian ? "Navigazione principale" : "Main navigation"} className="primary-nav">
          <Link href={home}>{italian ? "Atlante" : "Atlas"}</Link>
          <Link href={`${home}#filings`}>{italian ? "Partecipazioni" : "Filings"}</Link>
          <Link href={`${home}#methodology`}>{italian ? "Metodo" : "Methodology"}</Link>
        </nav>
        <Link
          className="language-link"
          href={alternateHref ?? homePath(italian ? "en" : "it")}
          hrefLang={italian ? "en" : "it"}
          lang={italian ? "en" : "it"}
          aria-label={italian ? "Read in English" : "Leggi in italiano"}
        >
          {italian ? "EN" : "IT"} <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const italian = locale === "it";
  const home = homePath(locale);
  return (
    <footer className="site-footer" lang={locale}>
      <div className="site-width footer-inner">
        <Link className="wordmark" href={home}>
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          Disparity<span className="brand-dot">.</span>
        </Link>
        <p>{italian ? "Un atlante della ricchezza personale." : "An atlas of personal wealth."}</p>
        <div className="footer-links">
          <Link href={`${home}#methodology`}>{italian ? "Metodo" : "Methodology"}</Link>
          <a href="https://github.com/f-gonzo/disparity">GitHub <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </footer>
  );
}
