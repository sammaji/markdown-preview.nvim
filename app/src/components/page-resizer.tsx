import type { KeyboardEvent, PointerEvent } from "react";

import { draggedWidth, type Side } from "@/lib/page-width";

const KEY_STEP = 20;

interface Props {
  side: Side;
  // the page's current width in pixels
  width: () => number;
  onResize: (width: number) => void;
  // the drag or key press is over, at this width
  onDone: (width: number) => void;
  onReset: () => void;
}

// a handle on one side of the page that changes its width
export function PageResizer({ side, width, onResize, onDone, onReset }: Props) {
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const startX = event.clientX;
    const start = width();
    let last = start;
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add("resizing-page");

    const move = (e: globalThis.PointerEvent) => {
      last = draggedWidth(start, e.clientX - startX, side, window.innerWidth);
      onResize(last);
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      document.body.classList.remove("resizing-page");
      // a click without a drag keeps the stylesheet's width
      if (last !== start) onDone(last);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const dx = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key];
    if (dx === undefined) return;
    event.preventDefault();
    const next = draggedWidth(width(), dx / 2, side, window.innerWidth);
    onResize(next);
    onDone(next);
  };

  return (
    <div
      className={`page-resizer ${side}`}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize page"
      title="Drag to resize, double-click to reset"
      tabIndex={0}
      contentEditable={false}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onDoubleClick={onReset}
    />
  );
}
