import type { HydratedScene, SceneNode } from '../../contracts/scene';
import { registry } from '../../registry/registry';
import { resolveBindings } from '../../renderer/bindings';

export const flattenScene = (node: SceneNode): SceneNode[] => [node, ...(node.children ?? []).flatMap(flattenScene)];

/** The checks SceneRenderer makes, so a built scene that would render a FallbackNode fails a test instead. */
export function invalidSceneNodes(scene: HydratedScene): string[] {
  return flattenScene(scene.layout).flatMap((node) => {
    const entry = registry[node.type];
    if (entry === undefined) return [`${node.id}: unknown type ${node.type}`];
    const { props, missingKeys } = resolveBindings(node.bind, scene.data);
    if (missingKeys.length > 0) return [`${node.id}: missing ${missingKeys.join(',')}`];
    const parsed = entry.propSchema.safeParse({ ...node.props, ...props });
    return parsed.success ? [] : [`${node.id}: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`];
  });
}
