const KEY = "mkdp-page-width";
export const MIN_WIDTH = 320;

export type Side = "left" | "right";

export function draggedWidth(
  start: number,
  dx: number,
  side: Side,
  viewport: number,
): number {
  const width = start + 2 * (side === "right" ? dx : -dx);
  return Math.round(Math.max(MIN_WIDTH, Math.min(width, viewport)));
}

export function loadWidth(): number | undefined {
  try {
    const width = Number(localStorage.getItem(KEY));
    return width >= MIN_WIDTH ? width : undefined;
  } catch {
    return undefined;
  }
}

export function saveWidth(width: number | undefined) {
  try {
    if (width === undefined) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(width));
  } catch {
    // the width just isn't remembered
  }
}
