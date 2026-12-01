// Walks up from an element to the nearest ancestor that actually scrolls
// (computed overflow-y: auto|scroll) — IntersectionObserver's `root`
// option needs the REAL scroll container, not the browser viewport, in an
// app whose own pages scroll an inner pane rather than the window. null
// (IntersectionObserver's own "use the viewport" default) only as a last
// resort, for the rare case a glyph somehow renders with no scrolling
// ancestor at all.
export function findScrollableAncestor(el: Element): Element | null {
  let node: Element | null = el.parentElement;
  while (node) {
    const overflowY = getComputedStyle(node).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
}
