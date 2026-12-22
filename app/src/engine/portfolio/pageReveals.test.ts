import { describe, expect, it } from 'vitest';
import type { HydratedScene, SceneNode } from '../../contracts/scene';
import { withPageReveals } from './pageReveals';

const leaf = (id: string): SceneNode => ({ id, type: 'metric', reveal: 99 });
const panel = (id: string, ...children: SceneNode[]): SceneNode => ({ id, type: 'panel', reveal: 99, children });
const grid = (id: string, ...children: SceneNode[]): SceneNode => ({ id, type: 'scene-grid', reveal: 99, children });

function revealsById(node: SceneNode, out: Record<string, number | undefined> = {}): Record<string, number | undefined> {
  out[node.id] = node.reveal;
  for (const child of node.children ?? []) revealsById(child, out);
  return out;
}

const scene = (layout: SceneNode): HydratedScene => ({ id: 's', title: 'S', intents: [], thinking: [], data: {}, layout });

describe('withPageReveals', () => {
  it('steps once per panel in reading order, the panel contents sharing its step', () => {
    const layout = grid('root', leaf('summary'), grid('row', panel('a', grid('g', leaf('a1'), leaf('a2'))), panel('b', leaf('b1'))));
    expect(revealsById(withPageReveals(scene(layout)).layout)).toEqual({ root: 0, summary: 0, row: 0, a: 1, g: 1, a1: 1, a2: 1, b: 2, b1: 2 });
  });

  it('caps the stagger at the sixth step', () => {
    const panels = Array.from({ length: 8 }, (_, index) => panel(`p${index}`, leaf(`l${index}`)));
    const result = revealsById(withPageReveals(scene(grid('root', ...panels))).layout);
    expect(panels.map((node) => result[node.id])).toEqual([0, 1, 2, 3, 4, 5, 5, 5]);
  });

  it('offsets panel steps when a hero precedes the scene, still capped at step 5', () => {
    const panels = Array.from({ length: 6 }, (_, index) => panel(`p${index}`, leaf(`l${index}`)));
    const result = revealsById(withPageReveals(scene(grid('root', ...panels)), 1).layout);
    expect(panels.map((node) => result[node.id])).toEqual([1, 2, 3, 4, 5, 5]);
  });

  it('leaves the input scene untouched', () => {
    const layout = grid('root', panel('a', leaf('a1')));
    withPageReveals(scene(layout));
    expect(revealsById(layout)).toEqual({ root: 99, a: 99, a1: 99 });
  });
});
