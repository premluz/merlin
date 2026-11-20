import { describe, expect, it } from "vitest";
import { groupNewsByDay } from "./newsDays";

// Local-time constructors, so the test holds in any timezone.
const at = (day: number, hour: number) => new Date(2026, 10, day, hour, 30).toISOString();
const NOW = new Date(2026, 10, 20, 12, 0);
const group = (stamps: string[]) => groupNewsByDay(stamps, (stamp) => stamp, NOW);

describe("groupNewsByDay", () => {
  it("labels today, yesterday and older days, newest first", () => {
    const days = group([at(18, 9), at(20, 8), at(19, 17), at(20, 11)]);
    expect(days.map((day) => day.label)).toEqual(["Today", "Yesterday", "Wednesday 18 November"]);
    expect(days[0]?.rows).toEqual([at(20, 11), at(20, 8)]);
  });

  it("puts a story from late last night under yesterday, not today", () => {
    expect(group([at(19, 23)]).map((day) => day.label)).toEqual(["Yesterday"]);
  });

  it("returns no groups for no rows", () => {
    expect(group([])).toEqual([]);
  });
});
