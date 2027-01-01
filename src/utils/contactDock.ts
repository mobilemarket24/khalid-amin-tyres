type Obstacle = Pick<DOMRect, "left" | "right" | "top" | "bottom"> & { pinned?: boolean; primary?: boolean };
type View = {
  width: number; base: number; ceiling: number; inset: number;
  button: number; gap: number; rtl: boolean;
};

// Recompute from the unshifted inset on every frame. The last layout
// (row, column, left or right) must never affect the next calculation.
export function contactSlot(view: View, obstacles: Obstacle[]) {
  const { width, base, ceiling, inset, button, gap, rtl } = view;
  const pair = 2 * button + gap;
  const sorted = [...obstacles].sort((a, b) => b.bottom - a.bottom);

  function fit(row: boolean, flip: boolean, protect: "all" | "primary" | "pinned" = "all") {
    const w = row ? pair : button;
    const h = row ? button : pair;
    const left = rtl !== flip ? inset : width - inset - w;
    let bottom = base;
    for (const rect of sorted) {
      if (rect.bottom <= bottom - h - 4) break;
      if (rect.right <= left - 4 || rect.left >= left + w + 4) continue;
      if (protect !== "all" && !rect.pinned && (protect === "pinned" || !rect.primary)) continue;
      if (rect.top < bottom + 4) bottom = rect.top - 6;
    }
    if (bottom - h < ceiling) return null;
    return { row, flip, lift: base - bottom };
  }

  // Prefer the familiar edge. Switch to a row before moving to the other side.
  // With a screen full of links, keep fixed bars and focused controls clear.
  return fit(false, false) ?? fit(true, false) ?? fit(false, true) ?? fit(true, true)
    ?? fit(true, false, "primary") ?? fit(true, true, "primary")
    ?? fit(true, false, "pinned") ?? fit(true, true, "pinned")
    ?? { row:true, flip:false, lift:0 };
}

// Handle Space on the disclosure summary only. In touch mode Chrome can
// deliver both key events without synthesizing a click after a quick tap.
export function enableContactSpace(summary: HTMLElement) {
  let armed = false;
  const space = (e: KeyboardEvent) => e.key === " " && !e.isComposing &&
    !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;

  summary.addEventListener("keydown", e => {
    if (!space(e)) { armed = false; return; }
    e.preventDefault();
    if (!e.repeat) armed = true;
  });
  summary.addEventListener("blur", () => { armed = false; });
  summary.addEventListener("keyup", e => {
    if (!armed || e.key !== " ") return;
    armed = false;
    if (!space(e)) return;
    e.preventDefault();
    summary.click();
  });
}
