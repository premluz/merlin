import { describe, expect, it } from "vitest";
import alertsJson from "../../universe/alerts.json";
import entitiesJson from "../../universe/entities.json";
import { SignalFeedPropsSchema } from "../contracts/props/signal-feed";
import { buildAlertRows } from "./alerts";

describe("alerts", () => {
  it("every standing alert points at a real universe entity", () => {
    for (const alert of Object.values(alertsJson as Record<string, { entityId: string }>)) {
      expect(Object.keys(entitiesJson)).toContain(alert.entityId);
    }
  });

  it("lists the standing alerts with an entity link column, even with no session activity", () => {
    const data = buildAlertRows([], {});
    expect(data.rows).toHaveLength(Object.keys(alertsJson).length);
    expect(data.columns.map((column) => column.type)).toEqual(["date", "entity", "severity", "string"]);
  });

  it("emits raw severity values the contract accepts", () => {
    const data = buildAlertRows([], {});
    expect(data.rows.every((row) => ["high", "medium", "low"].includes(String(row.severity)))).toBe(true);
    expect(SignalFeedPropsSchema.safeParse({ data }).success).toBe(true);
  });
});
