import type { HydratedScene, SceneNode } from '../../contracts/scene';

const PANEL_TYPE = 'panel';
// motion-brief.md "Stagger caps": a stagger shows order, so it stops at six
// steps (0–5) and the rest arrive with the sixth — the same cap
// AnimatedListItem applies on Explore and Entity Detail.
const LAST_STAGGER_STEP = 5;

function withReveal(node: SceneNode, reveal: number): SceneNode {
  const children = node.children?.map((child) => withReveal(child, reveal));
  return { ...node, reveal, ...(children === undefined ? {} : { children }) };
}

function renumber(node: SceneNode, next: { value: number }): SceneNode {
  const isSection = node.type === PANEL_TYPE || node.children === undefined || node.children.length === 0;
  if (isSection) {
    const step = Math.min(next.value, LAST_STAGGER_STEP);
    next.value += 1;
    return withReveal(node, step);
  }
  const children = node.children?.map((child) => renumber(child, next));
  return { ...node, reveal: 0, ...(children === undefined ? {} : { children }) };
}

// A scene mounted as a page arrives the way the other pages do: one step per
// section (a panel, or a leaf outside any panel) in reading order, a panel's
// contents rising with it. `startStep` offsets the first panel when a hero
// section precedes the scene on the same page.
export function withPageReveals(scene: HydratedScene, startStep = 0): HydratedScene {
  return { ...scene, layout: renumber(scene.layout, { value: startStep }) };
}
