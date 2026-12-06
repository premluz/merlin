import { isValidElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { HydratedScene } from "../contracts/scene";
import { FallbackNode } from "./FallbackNode";
import { SceneRenderer } from "./SceneRenderer";

// No DOM renderer in this suite (node environment): the element tree the
// renderer returns is inspected directly, so no node component is loaded.
function rootNodeContent(scene: HydratedScene): ReactNode {
  const suspense = SceneRenderer.type({ scene });
  if (!isValidElement<{ children: ReactNode }>(suspense)) throw new Error("SceneRenderer returned no element");
  const wrapper = suspense.props.children;
  if (!isValidElement<{ children: ReactNode }>(wrapper)) throw new Error("root node rendered no wrapper");
  return wrapper.props.children;
}

const sceneOfType = (type: string): HydratedScene => ({ id: "s", title: "S", intents: [], thinking: [], data: {}, layout: { id: "root", type } });

describe("SceneRenderer", () => {
  it.each(["constructor", "toString", "__proto__", "hasOwnProperty"])("renders an unknown-type card for the inherited name %s", (type) => {
    const content = rootNodeContent(sceneOfType(type));
    if (!isValidElement<{ reason: string }>(content)) throw new Error(`"${type}" rendered no element`);
    expect(content.type).toBe(FallbackNode);
    expect(content.props.reason).toBe("unknown-type");
  });
});
