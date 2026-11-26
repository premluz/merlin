import alertsJson from "../../universe/alerts.json";
import type { TableDataSet } from "../contracts/data";
import { getAlertSubjectEntity } from "./alertSubjectEntity";
import type { Turn } from "./stores/sessionStore";
import type { Artifact } from "./stores/artifactStore";

interface StandingAlert {
  id: string;
  date: string;
  entityId: string;
  label: string;
  headline: string;
  detail: string;
  severity: "high" | "medium" | "low";
}

const PUSHED_LABEL = "Pushed this session";

const standing = Object.values(alertsJson as Record<string, StandingAlert>);

// Everything that has triggered a notification (2026-10-25, Alerts page):
// the venue's standing alerts (universe/alerts.json — authored from facts
// already in the universe, never invented per-page) plus every alert pushed
// into this session (a turn whose artifact is a Monitor-module scene — the
// same test the bell's unseen badge uses). Newest first; SignalFeed sorts by
// its date column, so this only has to produce the rows.
export function buildAlertRows(turns: Turn[], artifacts: Record<string, Artifact>): TableDataSet {
  const rows: TableDataSet["rows"] = standing.map((alert) => ({
    date: alert.date,
    headline: { entityId: alert.entityId, label: alert.label },
    severity: alert.severity,
    detail: `${alert.headline} — ${alert.detail}`,
  }));

  for (const turn of turns) {
    const artifact = turn.artifactRef ? artifacts[turn.artifactRef] : undefined;
    if (artifact?.module !== "monitor") continue;
    const subject = getAlertSubjectEntity(artifact.scene);
    rows.push({
      date: new Date(turn.timestamp).toISOString().slice(0, 10),
      headline: subject ?? turn.sceneTitle ?? turn.utterance,
      severity: null,
      detail: `${PUSHED_LABEL} — ${turn.sceneTitle ?? turn.utterance}`,
    });
  }

  return {
    kind: "table",
    columns: [
      { key: "date", label: "Date", type: "date" },
      { key: "headline", label: "Subject", type: "entity" },
      { key: "severity", label: "Severity", type: "severity" },
      { key: "detail", label: "Alert", type: "string" },
    ],
    rows,
  };
}
