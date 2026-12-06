import { describe, expect, it, vi } from "vitest";
import type { HydratedScene } from "../contracts/scene";
import { createAlertQueue } from "./alertQueue";

const scene = (id: string): HydratedScene => ({ id, title: id, intents: [], thinking: [], data: {}, layout: { id: "root", type: "scene-grid" } });

describe("createAlertQueue", () => {
  it("presents an alert at once when nothing is in flight", () => {
    const present = vi.fn();
    createAlertQueue(present, () => false).push(scene("a"));
    expect(present).toHaveBeenCalledWith(scene("a"));
  });

  it("holds alerts while an answer is in flight, then presents them in order", () => {
    let busy = true;
    const shown: string[] = [];
    const queue = createAlertQueue((s) => shown.push(s.id), () => busy);
    queue.push(scene("a"));
    queue.push(scene("b"));
    expect(shown).toEqual([]);
    busy = false;
    queue.flush();
    expect(shown).toEqual(["a", "b"]);
  });

  it("stops after one alert when that alert's own trail makes the engine busy", () => {
    let busy = false;
    const shown: string[] = [];
    const queue = createAlertQueue((s) => {
      shown.push(s.id);
      busy = true;
    }, () => busy);
    queue.push(scene("a"));
    queue.push(scene("b"));
    expect(shown).toEqual(["a"]);
  });
});
