"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent
} from "react";
import { detectNativeSupport } from "@mojikumi/dom";
import { Mojikumi } from "@mojikumi/react";
import { PRESETS } from "mojikumi";
import type { Dictionary } from "../../content";
import { CheckIcon, ChevronDownIcon } from "../icons";
import { Snippet } from "../snippet";
import { TextEditor } from "./text-editor";

type PresetName = "minimal" | "article" | "book";
type Precision = "auto" | "full";
type Overrides = { justify?: boolean; indent?: boolean };
type SupportState = {
  trim: boolean;
  trimStart: boolean;
  trimBoth: boolean;
  autospace: boolean;
};
type ControlOption<T extends string | number> = {
  value: T;
  label: string;
};

const presetOptions: ControlOption<PresetName>[] = [
  { value: "minimal", label: "Minimal" },
  { value: "article", label: "Article" },
  { value: "book", label: "Book" }
];

const sizeRange = { min: 14, max: 32 };
const widthRange = { min: 14, max: 42 };

function measurements({ min, max }: typeof sizeRange, unit: string) {
  return Array.from({ length: max - min + 1 }, (_, index) => ({
    value: min + index,
    label: `${min + index} ${unit}`
  }));
}

function Sample({
  className = "",
  title,
  note,
  text,
  controls,
  children
}: {
  className?: string;
  title: string;
  note: string;
  text: string;
  controls: Dictionary["playground"]["controls"];
  children: (paragraphs: ReactNode) => ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const paragraphs = text.split(/\n{2,}/u);
  const visible = expanded ? paragraphs : paragraphs.slice(0, 1);
  return (
    <article className={`sample-card ${className}`}>
      <h2>{title}</h2>
      <small>{note}</small>
      {children(
        visible.map((paragraph, index) => (
          <p key={`${index}-${paragraph}`}>{paragraph}</p>
        ))
      )}
      {paragraphs.length > 1 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? controls.less : controls.more}
          <ChevronDownIcon size={14} />
        </button>
      )}
    </article>
  );
}

function SelectControl<T extends string | number>({
  label,
  value,
  options,
  onChange,
  compact = false
}: {
  label: string;
  value: T;
  options: readonly ControlOption<T>[];
  onChange: (value: T) => void;
  compact?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;
  const labelId = useId();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(null);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useLayoutEffect(() => {
    const menu = list.current;
    const field = root.current;
    if (!open || !menu || !field) return;
    const position = () => {
      const trigger = field.getBoundingClientRect();
      const below = window.innerHeight - trigger.bottom;
      const above = compact && below < 260 && trigger.top > below;
      menu.toggleAttribute("data-above", above);
      const room = (above ? trigger.top : below) - 16;
      menu.style.setProperty("--menu-room", `${Math.max(80, room)}px`);
    };
    position();
    // Leave room on both sides of the current value when opening a long list.
    const current = menu.children[selected];
    if (current instanceof HTMLElement) {
      menu.scrollTop = current.offsetTop - 2 * current.offsetHeight - 4;
    }
    window.addEventListener("resize", position);
    return () => window.removeEventListener("resize", position);
  }, [open, compact, selected]);

  useLayoutEffect(() => {
    const menu = list.current;
    if (!menu || active === null) return;
    const item = menu.children[active];
    if (!(item instanceof HTMLElement)) return;
    // Only scroll the options, never move the page or the settings panel.
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top - 4;
    if (bottom > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = bottom - menu.clientHeight + 4;
    }
  }, [active]);

  function commit(index: number) {
    const next = options[index];
    if (next && next.value !== value) onChange(next.value);
    setActive(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        setActive(active === null ? selected : Math.min(last, active + 1));
        break;
      case "ArrowUp":
        setActive(active === null ? selected : Math.max(0, active - 1));
        break;
      case "Home":
        setActive(0);
        break;
      case "End":
        setActive(last);
        break;
      case "Enter":
      case " ":
        if (active === null) setActive(selected);
        else commit(active);
        break;
      case "Escape":
        setActive(null);
        break;
      case "Tab":
        if (active !== null) commit(active);
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div className="control-field custom-select" ref={root}>
      <span id={labelId} className={compact ? "visually-hidden" : undefined}>
        {label}
      </span>
      <button
        type="button"
        role="combobox"
        className="select-trigger"
        aria-labelledby={labelId}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => setActive(open ? null : selected)}
        onBlur={() => setActive(null)}
        onKeyDown={handleKeyDown}
      >
        {options[selected]?.label}
        <span className="select-chevron" aria-hidden="true">
          <ChevronDownIcon size={14} />
        </span>
      </button>
      <div
        ref={list}
        className="select-options"
        id={listId}
        role="listbox"
        aria-labelledby={labelId}
        inert={!open}
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <div
            key={option.value}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === selected}
            data-active={index === active ? "" : undefined}
            className="select-option"
            onClick={() => commit(index)}
          >
            {option.label}
            {index === selected && <CheckIcon size={14} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function SegmentedControl<T extends string>({
  label,
  name,
  value,
  options,
  onChange
}: {
  label: string;
  name: string;
  value: T;
  options: readonly ControlOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="control-field segmented-field">
      <legend>{label}</legend>
      <div className="segmented-control">
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function RangeControl({
  label,
  value,
  unit,
  min,
  max,
  onChange
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const progress = ((value - min) / (max - min)) * 100;
  return (
    <label className="control-field">
      <span>
        {label}{" "}
        <output aria-label={`${label} ${value}`}>
          {value}
          {unit}
        </output>
      </span>
      <span
        className="range-control"
        style={{ "--range-progress": `${progress}%` } as CSSProperties}
      >
        <span className="range-track" aria-hidden="true">
          <span />
        </span>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          aria-label={label}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </span>
    </label>
  );
}

function ToggleControl({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="debug-control">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="check-mark" aria-hidden="true">
        <CheckIcon size={12} />
      </span>
      <span>{label}</span>
    </label>
  );
}

export function Playground({ dictionary }: { dictionary: Dictionary }) {
  const { controls, status, samples, sampleText } = dictionary.playground;
  const [text, setText] = useState(sampleText);
  /*
   * The library defaults to `minimal`, but the Playground exists to show what
   * Mojikumi can do, and `article` is the preset that does it. A visitor's
   * first render should be the full treatment, not the compromise.
   */
  const [preset, setPreset] = useState<PresetName>("article");
  const [font, setFont] = useState<"serif" | "sans-serif">("serif");
  const [size, setSize] = useState(18);
  const [width, setWidth] = useState(24);
  const [precision, setPrecision] = useState<Precision>("auto");
  const [debug, setDebug] = useState(false);
  /*
   * Only what the reader changed away from the preset. Everything downstream
   * reads the effective value, and the snippet prints just these — so what it
   * hands over is the shortest tag that reproduces what is on screen.
   */
  const [overrides, setOverrides] = useState<Overrides>({});
  const [support, setSupport] = useState<SupportState | null>(null);
  const [editing, setEditing] = useState(false);
  const [details, setDetails] = useState(false);
  const editorId = useId();
  const panelId = useId();
  const editorLabelId = useId();

  const defaults = PRESETS[preset];
  const justify = overrides.justify ?? defaults.justify;
  const indent = overrides.indent ?? Boolean(defaults.indent);

  function choosePreset(next: PresetName) {
    setPreset(next);
    setOverrides({});
  }

  function override(key: keyof Overrides, value: boolean) {
    setOverrides((current) => {
      const next = { ...current, [key]: value };
      /* Back at the preset's own answer is the same as never having said. */
      if (
        value === (key === "indent" ? Boolean(defaults.indent) : defaults[key])
      ) {
        delete next[key];
      }
      return next;
    });
  }

  const snippet = [
    "<script",
    '  src="https://cdn.mojikumi.jp/v1/mojikumi.min.js"',
    `  data-style="${preset}"`,
    ...(overrides.justify === undefined
      ? []
      : [`  data-justify="${overrides.justify}"`]),
    ...(overrides.indent === undefined
      ? []
      : [`  data-indent="${overrides.indent}"`]),
    "></script>"
  ].join("\n");

  const fontOptions: ControlOption<"serif" | "sans-serif">[] = [
    { value: "serif", label: controls.fontSerif },
    { value: "sans-serif", label: controls.fontSans }
  ];

  const precisionOptions: ControlOption<Precision>[] = [
    { value: "auto", label: controls.precisionAuto },
    { value: "full", label: controls.precisionFull }
  ];

  useEffect(() => {
    let cancelled = false;
    const updateSupport = () => {
      const context = document.querySelector<HTMLElement>(
        ".sample-card-active .sample-text"
      );
      const detected = detectNativeSupport(window, context ?? undefined);
      if (!cancelled) {
        setSupport({
          trim: detected.textSpacingTrim,
          trimStart: detected.textSpacingTrimStart,
          trimBoth: detected.textSpacingTrimBoth,
          autospace: detected.textAutospace
        });
      }
    };

    updateSupport();
    void document.fonts?.ready.then(updateSupport);
    return () => {
      cancelled = true;
    };
  }, [font]);

  const baseFont = font === "serif" ? "var(--font-display)" : "var(--font-ui)";
  // YakuHanJP only carries punctuation, so the running text comes from whatever
  // sits behind it. Noto Sans JP is the face the subset was cut from, which is
  // also how YakuHanJP is normally deployed.
  const yakuhanFont =
    font === "serif"
      ? "YakuHanMP, var(--font-display)"
      : "YakuHanJP, var(--font-yakuhan-sans)";

  /*
   * The three comparison cards take the alignment being demonstrated, so that
   * the only difference left between them is the typography. The Mojikumi card
   * is not given one: the preset decides it there, and an inline value would
   * also beat the check that withdraws justification from a line it wrecked.
   */
  const sampleStyle = {
    "--sample-width": `${width}em`,
    "--sample-font": baseFont,
    fontSize: `${size}px`,
    textAlign: justify ? "justify" : "start"
  } as CSSProperties;

  const yakuhanStyle = {
    ...sampleStyle,
    "--sample-font": yakuhanFont
  } as CSSProperties;

  const mojikumiStyle = {
    "--sample-width": `${width}em`,
    "--sample-font": baseFont,
    fontSize: `${size}px`
  } as CSSProperties;

  /*
   * Line ends only count as missing where the text is justified: a ragged line
   * has nothing to the right of its final comma, so trimming it is not a
   * feature this setting is going without.
   */
  const missing = support
    ? [
        !support.trim && status.missing.punctuation,
        defaults.lineStartTrim &&
          !support.trimStart &&
          status.missing.lineStart,
        defaults.lineEndTrim &&
          justify &&
          !support.trimBoth &&
          status.missing.lineEnd,
        defaults.autospace && !support.autospace && status.missing.autospace
      ].filter(Boolean)
    : [];
  /* This playground only offers auto and full, so the fallback is never off. */
  const usingFallback = precision === "full" || missing.length > 0;

  function reset() {
    setText(sampleText);
    setPreset("article");
    setOverrides({});
    setFont("serif");
    setSize(18);
    setWidth(24);
    setPrecision("auto");
    setDebug(false);
  }

  return (
    <section
      className="playground-workspace"
      aria-label={dictionary.playground.regionLabel}
    >
      <div className="playground-toolbar">
        <button
          type="button"
          aria-expanded={editing}
          aria-controls={editorId}
          onClick={() => setEditing(!editing)}
        >
          {controls.edit}
        </button>
        <div className="quick-settings">
          <SelectControl
            compact
            label={controls.preset}
            value={preset}
            options={presetOptions}
            onChange={choosePreset}
          />
          <SelectControl
            compact
            label={controls.font}
            value={font}
            options={fontOptions}
            onChange={setFont}
          />
          <SelectControl
            compact
            label={controls.size}
            value={size}
            options={measurements(sizeRange, controls.sizeUnit)}
            onChange={setSize}
          />
          <SelectControl
            compact
            label={controls.width}
            value={width}
            options={measurements(widthRange, controls.widthUnit)}
            onChange={setWidth}
          />
        </div>
        <button
          type="button"
          aria-controls={panelId}
          aria-expanded={details}
          onClick={() => setDetails(!details)}
        >
          {controls.details}
          <ChevronDownIcon size={14} />
        </button>
      </div>
      <div id={editorId} hidden={!editing} className="playground-editor">
        <TextEditor
          label={controls.text}
          labelId={editorLabelId}
          text={text}
          preset={preset}
          onChange={setText}
        />

        <small>{controls.privacy}</small>
      </div>
      <aside
        id={panelId}
        hidden={!details}
        className="playground-controls"
        aria-label={controls.heading}
      >
        <div className="controls-heading">
          <strong>{controls.heading}</strong>
          <button type="button" onClick={reset}>
            {controls.reset}
          </button>
        </div>

        <div className="control-grid">
          <SelectControl
            label={controls.preset}
            value={preset}
            options={presetOptions}
            onChange={choosePreset}
          />

          <SegmentedControl
            label={controls.font}
            name="sample-font"
            value={font}
            options={fontOptions}
            onChange={setFont}
          />

          <SegmentedControl
            label={controls.precision}
            name="sample-precision"
            value={precision}
            options={precisionOptions}
            onChange={setPrecision}
          />

          <RangeControl
            label={controls.size}
            value={size}
            unit={controls.sizeUnit}
            {...sizeRange}
            onChange={setSize}
          />

          <RangeControl
            label={controls.width}
            value={width}
            unit={controls.widthUnit}
            {...widthRange}
            onChange={setWidth}
          />
        </div>

        <p className="preset-note">{controls.presetNotes[preset]}</p>

        <div className="modifier-controls">
          <ToggleControl
            label={controls.justify}
            checked={justify}
            onChange={(value) => override("justify", value)}
          />
          <ToggleControl
            label={controls.indent}
            checked={indent}
            onChange={(value) => override("indent", value)}
          />
          <ToggleControl
            label={controls.debug}
            checked={debug}
            onChange={setDebug}
          />
        </div>

        {/* What is on screen, as the tag that reproduces it. */}
        <div className="playground-snippet">
          <p>{controls.snippetNote}</p>
          <Snippet
            language="HTML"
            source={snippet}
            title={dictionary.playground.title}
            labels={dictionary.codeCopy}
          />
        </div>
      </aside>

      <section className="comparison" aria-live="polite">
        <details className="compat-status">
          <summary>
            <span
              className={`compat-status-dot ${
                usingFallback ? "is-fallback" : "is-native"
              }`}
              aria-hidden="true"
            />
            <strong>
              {precision === "full"
                ? status.fallbackDemo
                : missing.length > 0
                ? `${status.supplementing}${missing.join(
                    status.missingSeparator
                  )}`
                : status.native}
            </strong>
            <ChevronDownIcon size={14} />
          </summary>
          <p>{status.note}</p>
        </details>

        <Sample
          className="sample-card-before"
          title={samples.before.title}
          note={samples.before.note}
          text={text}
          controls={controls}
        >
          {(paragraphs) => (
            <div className="sample-text" lang="ja" style={sampleStyle}>
              {paragraphs}
            </div>
          )}
        </Sample>

        <Sample
          className="sample-card-yakuhan"
          title={samples.yakuhan.title}
          note={samples.yakuhan.note}
          text={text}
          controls={controls}
        >
          {(paragraphs) => (
            <div className="sample-text" lang="ja" style={yakuhanStyle}>
              {paragraphs}
            </div>
          )}
        </Sample>

        <Sample
          title={samples.native.title}
          note={samples.native.note}
          text={text}
          controls={controls}
        >
          {(paragraphs) => (
            <div
              className="sample-text mjk mjk-minimal"
              lang="ja"
              style={sampleStyle}
            >
              {paragraphs}
            </div>
          )}
        </Sample>

        <Sample
          className="sample-card-active"
          title={samples.mojikumi.title}
          note={
            usingFallback
              ? samples.mojikumi.noteFallback
              : samples.mojikumi.noteNative
          }
          text={text}
          controls={controls}
        >
          {(paragraphs) => (
            <Mojikumi
              key={font}
              as="div"
              className="sample-text"
              lang="ja"
              preset={preset}
              precision={precision}
              debug={debug}
              justify={justify}
              indent={indent}
              style={mojikumiStyle}
            >
              {paragraphs}
            </Mojikumi>
          )}
        </Sample>

        <p className="comparison-credit">{dictionary.playground.credit}</p>
      </section>
    </section>
  );
}
