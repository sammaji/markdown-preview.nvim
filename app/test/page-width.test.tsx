import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { PageResizer } from "@/components/page-resizer";
import { draggedWidth, loadWidth, MIN_WIDTH, saveWidth } from "@/lib/page-width";

// @ts-expect-error React's act environment flag
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe("draggedWidth", () => {
  test("dragging a side out widens the page on both sides", () => {
    expect(draggedWidth(900, 50, "right", 2000)).toBe(1000);
    expect(draggedWidth(900, -50, "left", 2000)).toBe(1000);
  });

  test("dragging a side in narrows the page", () => {
    expect(draggedWidth(900, -50, "right", 2000)).toBe(800);
    expect(draggedWidth(900, 50, "left", 2000)).toBe(800);
  });

  test("stays between the minimum and the window's width", () => {
    expect(draggedWidth(900, -1000, "right", 2000)).toBe(MIN_WIDTH);
    expect(draggedWidth(900, 1000, "right", 1200)).toBe(1200);
  });
});

describe("the remembered width", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  test("is kept until it is reset", () => {
    expect(loadWidth()).toBeUndefined();
    saveWidth(1200);
    expect(loadWidth()).toBe(1200);
    saveWidth(undefined);
    expect(loadWidth()).toBeUndefined();
  });

  test("ignores values that aren't a usable width", () => {
    for (const value of ["abc", "10", "-5", ""]) {
      localStorage.setItem("mkdp-page-width", value);
      expect(loadWidth()).toBeUndefined();
    }
  });

  test("works without storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(loadWidth()).toBeUndefined();
    expect(() => saveWidth(1200)).not.toThrow();
  });
});

describe("PageResizer", () => {
  let container: HTMLDivElement;
  let root: Root;
  const onResize = vi.fn();
  const onDone = vi.fn();
  const onReset = vi.fn();

  beforeEach(() => {
    // jsdom has no pointer capture
    HTMLElement.prototype.setPointerCapture = () => {};
    window.innerWidth = 2000;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() =>
      root.render(
        <PageResizer
          side="right"
          size={{ width: 900, max: 2000 }}
          onResize={onResize}
          onDone={onDone}
          onReset={onReset}
        />,
      ),
    );
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.clearAllMocks();
  });

  const handle = () => container.querySelector<HTMLElement>(".page-resizer")!;
  const pointer = (type: string, clientX: number) =>
    act(() => {
      handle().dispatchEvent(
        new PointerEvent(type, { bubbles: true, button: 0, clientX }),
      );
    });

  test("a drag resizes the page as it moves and reports the final width", () => {
    pointer("pointerdown", 100);
    expect(document.body.classList).toContain("resizing-page");
    pointer("pointermove", 120);
    pointer("pointermove", 150);
    expect(onResize.mock.calls).toEqual([[940], [1000]]);
    expect(onDone).not.toHaveBeenCalled();

    pointer("pointerup", 150);
    expect(onDone).toHaveBeenCalledExactlyOnceWith(1000);
    expect(document.body.classList).not.toContain("resizing-page");

    // the drag is over: moving no longer resizes
    pointer("pointermove", 300);
    expect(onResize).toHaveBeenCalledTimes(2);
  });

  test("a click without a drag keeps the stylesheet's width", () => {
    pointer("pointerdown", 100);
    pointer("pointerup", 100);
    expect(onDone).not.toHaveBeenCalled();
  });

  test("the arrow keys resize the page", () => {
    act(() => {
      handle().dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    expect(onResize).toHaveBeenCalledExactlyOnceWith(920);
    expect(onDone).toHaveBeenCalledExactlyOnceWith(920);
  });

  test("Enter resets the width", () => {
    act(() => {
      handle().dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    });
    expect(onReset).toHaveBeenCalledOnce();
    expect(onDone).not.toHaveBeenCalled();
  });

  test("tells assistive technology the width and its bounds", () => {
    expect(handle().getAttribute("aria-valuenow")).toBe("900");
    expect(handle().getAttribute("aria-valuemin")).toBe(String(MIN_WIDTH));
    expect(handle().getAttribute("aria-valuemax")).toBe("2000");
  });

  test("key presses before the next frame each start from the last width", () => {
    // the page's real width follows each resize; `size` (900) has not caught up
    let live = 900;
    Object.defineProperty(container, "offsetWidth", { get: () => live });
    onResize.mockImplementation((width: number) => (live = width));
    const right = () =>
      act(() => {
        handle().dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
        );
      });
    right();
    right();
    expect(onDone.mock.calls).toEqual([[920], [940]]);
  });

  test("the bounds contain the width in a window narrower than the minimum", () => {
    act(() =>
      root.render(
        <PageResizer
          side="right"
          size={{ width: 300, max: 300 }}
          onResize={onResize}
          onDone={onDone}
          onReset={onReset}
        />,
      ),
    );
    expect(handle().getAttribute("aria-valuenow")).toBe("300");
    expect(handle().getAttribute("aria-valuemin")).toBe("300");
    expect(handle().getAttribute("aria-valuemax")).toBe("300");
  });

  test("a double-click resets the width", () => {
    act(() => {
      handle().dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
    expect(onReset).toHaveBeenCalledOnce();
  });

  test("is left out of an editable page", () => {
    expect(handle().getAttribute("contenteditable")).toBe("false");
  });
});
