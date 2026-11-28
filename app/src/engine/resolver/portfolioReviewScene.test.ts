import { describe, expect, it } from "vitest";
import type { SceneNode } from "../../contracts/scene";
import { registry } from "../../registry/registry";
import { resolveBindings } from "../../renderer/bindings";
import { createKeywordResolver } from "./keywordResolver";

const resolver = createKeywordResolver();
const sceneIdFor = async (query: string): Promise<string | undefined> => (await resolver.resolve(query))?.scene.id;
const flatten = (node: SceneNode): SceneNode[] => [node, ...(node.children ?? []).flatMap(flatten)];

describe("portfolio-review scene", () => {
  it("answers portfolio questions without taking the risk desk's queries", async () => {
    expect(await sceneIdFor("portfolio review")).toBe("portfolio-review");
    expect(await sceneIdFor("where did my portfolio value come from")).toBe("portfolio-review");
    expect(await sceneIdFor("how is my portfolio doing")).toBe("portfolio-review");
    expect(await sceneIdFor("portfolio risk overview")).toBe("risk-desk-dashboard");
    expect(await sceneIdFor("show me the risk desk dashboard")).toBe("risk-desk-dashboard");
    expect(await sceneIdFor("conservative portfolio opportunities")).toBe("asset-discovery");
  });

  // The fixture coverage for value-bridge and allocation-sunburst: every node
  // must pass the same checks SceneRenderer makes, or it renders a FallbackNode.
  it("renders every node, with gapless reveals", async () => {
    const resolved = await resolver.resolve("portfolio review");
    if (resolved === null) throw new Error("portfolio-review did not resolve");
    const nodes = flatten(resolved.scene.layout);
    expect(nodes.map((node) => node.reveal)).toEqual(nodes.map((_, index) => index));
    expect(nodes.map((node) => node.type)).toEqual(expect.arrayContaining(["value-bridge", "allocation-sunburst"]));
    const invalid = nodes.filter((node) => {
      const entry = registry[node.type];
      if (entry === undefined) return true;
      const { props, missingKeys } = resolveBindings(node.bind, resolved.scene.data);
      return missingKeys.length > 0 || !entry.propSchema.safeParse({ ...node.props, ...props }).success;
    });
    expect(invalid.map((node) => node.id)).toEqual([]);
  });
});
