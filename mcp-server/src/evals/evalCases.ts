// Phase 27 eval set. Each case states what a correct answer must contain;
// runEvals.ts scores live gateway output against it. Cases come from real
// failures seen while building (AMD -> Amazon substitution, declined brand
// names, padded "not covered" lists) plus control cases. Phase 28 adds the
// market overview, overlaid comparison and financials; every answered scene
// must also carry a clean, grounded analysis (analysisChecks.ts).

export type SceneCase = {
  query: string;
  answerable: boolean;
  // Exact set of entity ids the scene must show; omitted when the question names none.
  entities?: readonly string[];
  // Registry node types that must appear (Phase 28 panels).
  panels?: readonly string[];
};

export const SCENE_CASES: readonly SceneCase[] = [
  { query: "compare nvidia and amd stock", answerable: true, entities: ["us-nvda"] },
  { query: "google vs facebook valuation", answerable: true, entities: ["us-googl", "us-meta"], panels: ["data-table"] },
  { query: "btc and eth price trend", answerable: true, entities: ["bitcoin", "ethereum"] },
  { query: "what are analysts saying about visa", answerable: true, entities: ["us-v"] },
  { query: "home depot vs walmart", answerable: true, entities: ["us-hd", "us-wmt"] },
  { query: "netflix earnings", answerable: true, entities: ["us-nflx"] },
  { query: "how is tesla doing this week", answerable: true, entities: ["us-tsla"] },
  { query: "solana news", answerable: true, entities: ["solana"] },
  { query: "biggest tech stocks right now", answerable: true },
  { query: "how is the market today", answerable: true, panels: ["asset-card-grid", "news-feed"] },
  { query: "compare bitcoin ethereum and solana price moves", answerable: true, entities: ["bitcoin", "ethereum", "solana"], panels: ["trend-chart"] },
  { query: "apple financials over the last five years", answerable: true, entities: ["us-aapl"], panels: ["financial-statement-chart"] },
  { query: "explain how apple and microsoft compare", answerable: true, entities: ["us-aapl", "us-msft"] },
  { query: "write me a poem about the sea", answerable: false },
  { query: "what's the weather in paris", answerable: false },
];

export const SYNTHESIS_IDS: readonly string[] = ["us-aapl", "us-tsla", "us-jpm", "bitcoin"];
