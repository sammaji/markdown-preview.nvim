import {
  useEffect,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";

import { draggedWidth, MIN_WIDTH, type Side } from "@/lib/page-width";

const KEY_STEP = 20;

export interface PageSize {
  width: number;
  max: number;
}

export function usePageSize(
  page: RefObject<HTMLElement | null>,
  ready: unknown,
): PageSize {
  const [size, setSize] = useState<PageSize>({ width: 0, max: 0 });
  useEffect(() => {
    const element = page.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      setSize({ width: element.offsetWidth, max: window.innerWidth }),
    );
    observer.observe(element);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, [page, ready]);
  return size;
}

interface Props {
  side: Side;
  size: PageSize;
  onResize: (width: number) => void;
  // the drag or key press is over, at this width
  onDone: (width: number) => void;
  onReset: () => void;
}

// the page's width right now: `size` only catches up once the browser has
// rendered, and two key presses can come before that
function liveWidth(handle: HTMLElement, size: PageSize) {
  return handle.parentElement?.offsetWidth || size.width;
}

// a handle on one side of the page that changes its width
export function PageResizer({ side, size, onResize, onDone, onReset }: Props) {
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const startX = event.clientX;
    const start = liveWidth(handle, size);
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
    if (event.key === "Enter") {
      event.preventDefault();
      onReset();
      return;
    }
    const dx = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key];
    if (dx === undefined) return;
    event.preventDefault();
    const next = draggedWidth(
      liveWidth(event.currentTarget, size),
      dx / 2,
      side,
      window.innerWidth,
    );
    onResize(next);
    onDone(next);
  };

  return (
    <div
      className={`page-resizer ${side}`}
      role="separator"
      aria-orientation="vertical"
      aria-label="Page width"
      aria-valuenow={size.width}
      // a window narrower than MIN_WIDTH makes the page narrower too
      aria-valuemin={Math.min(MIN_WIDTH, size.width)}
      aria-valuemax={Math.max(size.max, size.width)}
      title="Drag or use the arrow keys to resize; double-click or press Enter to reset"
      tabIndex={0}
      contentEditable={false}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onDoubleClick={onReset}
    />
  );
}
