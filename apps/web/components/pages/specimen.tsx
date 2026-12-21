"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "../../content";
import { ChevronDownIcon } from "../icons";

// Both readings share the same text. Only the marked spaces change in the second.
const samples = [
  {
    id: "punctuation",
    text: (
      <>
        <mark>「</mark>
        <mark className="closing">、</mark>
        <mark className="closing">」</mark>「<mark className="closing">。</mark>
        」などの句読点や<mark className="closing">、</mark>「（
        <mark className="closing">」</mark>「）」などの括弧類を総称して、約物といいます。
      </>
    )
  },
  {
    id: "sunlight",
    text: (
      <>
        <mark>「</mark>木漏れ日」とは、木々の葉の隙間を通って差し込む日光のことをいう。
      </>
    )
  },
  {
    id: "lightYear",
    text: (
      <>
        <mark>「</mark>光年」は時間の単位ではなく、距離の単位である。光が真空中を
        <mark className="number">1</mark>年間に進む距離を<mark className="number">1</mark>
        光年という。
      </>
    )
  },
  {
    id: "rain",
    text: (
      <>
        <mark>「</mark>
        もうすぐ雨が降るね」と彼女は言った。窓の外では、風に揺れる木々の葉が裏返っていた。
      </>
    )
  },
  {
    id: "cat",
    text: (
      <>
        <mark>「</mark>吾輩は猫である。名前はまだ無い<mark className="closing">。</mark>」
        <br />
        <mark>「</mark>どこで生れたかとんと見当がつかぬ<mark className="closing">。</mark>」
      </>
    )
  }
] as const;

export function Specimen({ labels }: { labels: Dictionary["home"]["compare"] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [highlight, setHighlight] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % samples.length), 8000);
    return () => window.clearTimeout(timer);
  }, [playing, index]);

  function step(direction: number) {
    setPlaying(false);
    setIndex((index + direction + samples.length) % samples.length);
  }

  return (
    <div className="specimen" data-no-mojikumi>
      <div className="specimen-controls">
        <strong aria-live={playing ? "off" : "polite"}>{labels[(samples[index] ?? samples[0]).id]}</strong>
        <label>
          <input
            type="checkbox"
            checked={highlight}
            onChange={(e) => setHighlight(e.target.checked)}
          />
          {labels.highlight}
        </label>
      </div>
      {[labels.before, "Mojikumi"].map((name, row) => (
        <div
          key={name}
          className="reading"
          data-adjusted={row === 1}
          data-highlight={highlight}
        >
          {name}
          <div className="passages" lang="ja">
            {samples.map(({ id, text }, i) => (
              <p key={id} aria-hidden={i !== index}>
                {text}
              </p>
            ))}
          </div>
        </div>
      ))}
      <div className="specimen-player">
        <button
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? labels.pause : labels.play}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d={playing ? "M4 2h3v12H4zM9 2h3v12H9z" : "M4 2l10 6-10 6z"} />
          </svg>
        </button>
        <div className="specimen-track" aria-hidden="true">
          {samples.map(({ id }, i) => (
            <span key={id} data-current={i === index} />
          ))}
        </div>
        <button aria-label={labels.previous} onClick={() => step(-1)}>
          <ChevronDownIcon size={17} style={{ transform: "rotate(90deg)" }} />
        </button>
        <span>
          {index + 1} / {samples.length}
        </span>
        <button aria-label={labels.next} onClick={() => step(1)}>
          <ChevronDownIcon size={17} style={{ transform: "rotate(-90deg)" }} />
        </button>
      </div>
    </div>
  );
}
