"use client";

import { useEffect, useId, useRef, type ReactNode, type Touch } from "react";
import { CloseIcon } from "./icons";

export function MobileSheet({
  title,
  closeLabel,
  children,
  onClose
}: {
  title: ReactNode;
  closeLabel: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const swipe = useRef<Touch | null>(null);

  useEffect(() => {
    const dialog = ref.current!;
    const desktop = window.matchMedia("(min-width: 861px)");
    const close = () => dialog.close();
    dialog.showModal();
    dialog
      .querySelector('[aria-current="location"]')
      ?.scrollIntoView({ block: "nearest", behavior: "instant" });
    desktop.addEventListener("change", close);
    return () => {
      desktop.removeEventListener("change", close);
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="mobile-sheet"
      aria-labelledby={heading}
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as Element).closest("a")) {
          e.currentTarget.close();
        }
      }}
      onTouchStart={(e) => {
        // A swipe inside a scrolled list should only scroll the list.
        const list = (e.target as Element).closest(".sheet-body");
        swipe.current = e.touches.length === 1 && !list?.scrollTop ? e.touches.item(0) : null;
      }}
      onTouchCancel={() => {
        swipe.current = null;
      }}
      onTouchEnd={(e) => {
        const start = swipe.current;
        const end = e.changedTouches.item(0);
        swipe.current = null;
        if (!start || !end) return;
        const dy = end.clientY - start.clientY;
        if (dy > 64 && dy > Math.abs(end.clientX - start.clientX)) e.currentTarget.close();
      }}
    >
      <div className="sheet-inner">
        <div className="sheet-heading">
          <h2 id={heading}>{title}</h2>
          <button type="button" aria-label={closeLabel} onClick={() => ref.current?.close()}>
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
