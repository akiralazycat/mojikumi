import Link from "next/link";
import type { Dictionary, Locale } from "../content";
import { pageHref } from "../lib/site";
import { HeaderMenu } from "./header-menu";

export function SiteHeader({
  dictionary,
  locale
}: {
  dictionary: Dictionary;
  locale: Locale;
}) {
  return (
    <header className="site-header" data-no-mojikumi>
      <Link className="brand" href={pageHref(locale, "home")} aria-label={dictionary.nav.home}>
        <span className="brand-mark" aria-hidden="true" />
        Mojikumi
      </Link>
      <HeaderMenu dictionary={dictionary} locale={locale} />
    </header>
  );
}
