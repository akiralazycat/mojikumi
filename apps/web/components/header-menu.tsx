"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Dictionary, Locale } from "../content";
import { chemUrl, mathUrl, pageHref, releasesUrl, repositoryUrl } from "../lib/site";
import { ContentsIcon, MenuIcon } from "./icons";
import { LangToggle } from "./lang-toggle";
import { MobileSheet } from "./mobile-sheet";
import { ThemeToggle, useTheme } from "./theme-toggle";

type Chapter = { id: string; navLabel: string; index: string; group?: string };

function ChapterList({ chapters, active }: { chapters: Chapter[]; active: string }) {
  const groups: { title: string | undefined; items: Chapter[] }[] = [];
  for (const chapter of chapters) {
    const last = groups.at(-1);
    if (!last || chapter.group) groups.push({ title: chapter.group, items: [chapter] });
    else last.items.push(chapter);
  }
  return groups.map(({ title, items }) => {
    const links = items.map(({ id, index, navLabel }) => (
      <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
        <small>{index}</small>
        {navLabel}
      </a>
    ));
    if (!title) return links;
    return (
      <details key={title} name="chapters" open={items.some((item) => item.id === active)}>
        <summary>{title}</summary>
        {links}
      </details>
    );
  });
}

export function HeaderMenu({
  dictionary,
  locale
}: {
  dictionary: Dictionary;
  locale: Locale;
}) {
  const [sheet, setSheet] = useState<"menu" | "contents" | null>(null);
  const [active, setActive] = useState("");
  const theme = useTheme();
  const pathname = usePathname();
  const { nav, start, docs } = dictionary;
  const current = pathname.replace(/\/?$/, "/");
  const links = [
    { href: pageHref(locale, "home"), label: "Overview" },
    {
      href: pageHref(locale, "start"),
      label: nav.start,
      chapters: [...start.guides, start.trouble]
    },
    {
      href: pageHref(locale, "docs"),
      label: nav.docs,
      chapters: [...docs.sections, docs.policy]
    },
    { href: pageHref(locale, "playground"), label: nav.playground },
    { href: pageHref(locale, "benchmarks"), label: nav.benchmarks }
  ];
  const page = links.find((link) => link.href === current);
  const chapters = page?.chapters;
  const chapter = chapters?.find((item) => item.id === active) ?? chapters?.[0];

  useEffect(() => {
    setSheet(null);
    const sections = Array.from(
      document.querySelectorAll(".docs-content section[id]")
    ).reverse();
    if (!sections.length) return;
    function update() {
      const bottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const section = sections.find(
        (node) => bottom || node.getBoundingClientRect().top <= 100
      );
      setActive((section ?? sections.at(-1))?.id ?? "");
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  function navigation(mobile: boolean) {
    return (
      <>
        <nav aria-label={nav.label}>
          {links.map(({ href, label }) => (
            <div key={href}>
              <Link href={href} aria-current={current === href ? "page" : undefined}>
                {label}
              </Link>
              {!mobile && current === href && chapters && (
                <div className="section-nav">
                  {chapters.map(({ id, navLabel }) => (
                    <a
                      key={id}
                      href={`#${id}`}
                      aria-current={chapter?.id === id ? "location" : undefined}
                    >
                      {navLabel}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="external-links">
            {!mobile && <small>Tools</small>}
            <a href={mathUrl}>Math ↗</a>
            <a href={chemUrl}>Chem ↗</a>
            {!mobile && <small>Resources</small>}
            <a href={releasesUrl}>Changelog ↗</a>
            <a href={repositoryUrl}>{nav.github} ↗</a>
          </div>
        </nav>
        <div className="settings">
          <LangToggle dictionary={dictionary} locale={locale} />
          <ThemeToggle dictionary={dictionary} mobile={mobile} {...theme} />
        </div>
      </>
    );
  }

  return (
    <>
      <div className={chapter ? "reading-bar" : "header-menu"}>
        {chapter && (
          <button type="button" aria-haspopup="dialog" onClick={() => setSheet("contents")}>
            <ContentsIcon size={18} />
            {nav.contents}
            <small>{chapter.navLabel}</small>
          </button>
        )}
        <button type="button" aria-haspopup="dialog" onClick={() => setSheet("menu")}>
          {nav.menu}
          <MenuIcon size={18} />
        </button>
      </div>
      <div className="header-panel">{navigation(false)}</div>
      {sheet && (
        <MobileSheet
          title={
            sheet === "contents" && chapters ? (
              <>
                {page?.label} · {nav.contents}{" "}
                <small>{nav.chapterCount.replace("{count}", String(chapters.length))}</small>
              </>
            ) : (
              nav.menu
            )
          }
          closeLabel={nav.close}
          onClose={() => setSheet(null)}
        >
          {sheet === "contents" && chapters && chapter ? (
            <nav aria-label={nav.contents} className="mobile-chapters">
              <ChapterList chapters={chapters} active={chapter.id} />
            </nav>
          ) : (
            navigation(true)
          )}
        </MobileSheet>
      )}
    </>
  );
}
