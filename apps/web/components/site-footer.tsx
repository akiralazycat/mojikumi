import Link from "next/link";
import type { Dictionary, Locale } from "../content";
import { npmUrl, pageHref } from "../lib/site";

export function SiteFooter({
  dictionary,
  locale
}: {
  dictionary: Dictionary;
  locale: Locale;
}) {
  const { footer } = dictionary;
  return (
    <footer className="site-footer">
      <span>{footer.copyright}</span>
      <a href={npmUrl}>{footer.npm}</a>
      <Link href={pageHref(locale, "privacy")}>{footer.privacy}</Link>
      <Link href={pageHref(locale, "terms")}>{footer.terms}</Link>
      <span>
        {footer.license} · {footer.credit}
      </span>
    </footer>
  );
}
