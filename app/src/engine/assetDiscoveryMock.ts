import type { MarketAsset } from "./assetDiscovery";
import { buildMockAsset } from "./mockAssetBuilder";
import { MOCK_SEEDS } from "./mockSeeds";

// Direct feedback (2026-07-20): the tracked-assets grid read as too thin
// at 4 real cards — demo density needs a fuller browsing surface. These
// are filler, not universe entities (mockSeeds.ts says which rows are real
// assets and which are fictional): no `intent`
// (never investigable — "nothing is linked or dynamic" on these rows by
// design, same honesty precedent as Data Sources' own mock catalog and
// the Solent-repositioning order's "not yet analyzed" row), no backing
// series in universe/datasets.json. Values are deterministic (seeded by
// index, not Math.random) so the grid renders identically every load —
// same "seeded generator, committed, not ad-hoc" discipline Phase 8E's
// fixture-density script already established.
export const CATEGORY_LABELS: Record<string, string> = {
  "covered-bond": "Covered Bond",
  "real-estate": "Real Estate",
  "credit-fund": "Credit Fund",
  commodities: "Commodities",
  crypto: "Crypto",
  equity: "Equity",
  asset: "Other",
};

const SPARKLINE_LENGTH = 14;
// As long as the universe's own daily series, so mock filler answers the
// same Discover ranges the real assets do.
const HISTORY_LENGTH = 85;

// Same anchor the real yield-volatility-90d fixtures end on (Phase 2
// universe data) — mock filler's chart reads as a continuation of the
// same timeline rather than leaking an internal "mock-day-N" label into
// the UI (caught live: EntityDetailPage's Trend chart, unlike the bare
// Sparkline glyph elsewhere, actually renders x-axis tick labels).
const SERIES_ANCHOR_DATE = new Date('2026-07-02T00:00:00Z');

function formatMockDate(dayOffset: number, length: number): string {
  const date = new Date(SERIES_ANCHOR_DATE);
  date.setUTCDate(date.getUTCDate() - (length - 1 - dayOffset));
  return date.toISOString().slice(0, 10);
}

// Peak swing either side of baseValue. Unchanged from the two sine terms
// this generator used until 2026-11-12 (.15 + .08), so mock values and the
// deltas quoted off them stay in the range they always had.
const WIGGLE_AMPLITUDE = 0.23;
// A price row's swing either side of its middle, as a share of its price.
const PRICE_SWING_RATIO = 0.06;
// How much of each day's move carries into the next. Above zero, moves come
// in runs (a trend, then a turn) instead of flipping direction daily.
const WALK_MOMENTUM = 0.6;

// Integer hash → [0, 1). No Math.random: the same inputs give the same
// glyph on every render and in every screenshot.
function seededUnit(seed: number, step: number): number {
  let hash = Math.imul(seed ^ Math.imul(step + 1, 374761393), 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
}

// Deterministic trend glyph — a plausible-looking series that's stable
// across renders/screenshots rather than actual synthetic history. Exported:
// EntitiesPage reuses this exact generator for the Discover strips'
// no-real-data rows (Mira Voss, Vulcan Materials, Kestrel Holdings —
// explicit architect ruling, 2026-07-25) rather than a second
// implementation.
//
// A momentum walk since 2026-11-12 (direct feedback: the strip sparklines
// read "jittery", "must be more natural"). The sine pair it replaces
// completed a cycle every seven points, which at 14 points is a zigzag, and
// seedIndex only shifted its phase — callers that seed by an id's LENGTH
// got the identical shape on every row. baseValue is now mixed into the
// seed, so two rows differ whenever either input does.
export function mockSparkline(baseValue: number, seedIndex: number, length: number = SPARKLINE_LENGTH, swing: number = WIGGLE_AMPLITUDE): { x: string; y: number }[] {
  const seed = Math.imul(Math.round(baseValue * 100), 31) + seedIndex;
  const offsets: number[] = [];
  let velocity = 0;
  let offset = 0;
  for (let day = 0; day < length; day++) {
    velocity = velocity * WALK_MOMENTUM + (seededUnit(seed, day) - 0.5);
    offset += velocity;
    offsets.push(offset);
  }
  // Centre the walk on baseValue and scale it to the swing, so the shape
  // varies per row but the magnitude never does.
  const mid = (Math.max(...offsets) + Math.min(...offsets)) / 2;
  const halfRange = (Math.max(...offsets) - Math.min(...offsets)) / 2 || 1;
  return offsets.map((value, day) => {
    const wiggle = ((value - mid) / halfRange) * swing;
    return { x: formatMockDate(day, length), y: roundLike(baseValue + wiggle, baseValue) };
  });
}

// Sub-dollar prices (XRP, DOGE) need four decimals; two would flatten them.
function roundLike(value: number, reference: number): number {
  const factor = Math.abs(reference) >= 1 ? 100 : 10000;
  return Math.round(value * factor) / factor;
}

// A price row's history ends on its quoted price, so the card's price and
// the last point of its chart agree. A fixed swing in dollars would leave a
// $59,000 coin flat and a $0.06 coin wild, so prices swing by a share of
// themselves instead.
function priceHistory(price: number, swingRatio: number, seedIndex: number): { x: string; y: number }[] {
  const points = mockSparkline(price, seedIndex, HISTORY_LENGTH, price * swingRatio);
  const shift = price - (points[points.length - 1]?.y ?? price);
  return points.map((point) => ({ x: point.x, y: roundLike(point.y + shift, price) }));
}

// Fills each category to `perCategory` cards, real assets first (still
// linked/dynamic where they carry an intent), mock filler after —
// mock filler never carries `intent`, so it can never resolve to an
// investigation regardless of card-click wiring elsewhere.
export function getMockFilledAssets(realAssets: MarketAsset[], perCategory: number): MarketAsset[] {
  const byCategory = new Map<string, MarketAsset[]>();
  for (const asset of realAssets) {
    const list = byCategory.get(asset.category) ?? [];
    list.push(asset);
    byCategory.set(asset.category, list);
  }

  const categories = new Set([...Object.keys(MOCK_SEEDS), ...byCategory.keys()]);
  const combined: MarketAsset[] = [];
  for (const category of categories) {
    const real = byCategory.get(category) ?? [];
    combined.push(...real);
    const seeds = MOCK_SEEDS[category] ?? [];
    const needed = Math.max(0, perCategory - real.length);
    for (let index = 0; index < Math.min(needed, seeds.length); index++) {
      const seed = seeds[index];
      if (!seed) continue;
      // Sparkline trend reflects the primary quoted metric: yield for yield-bearing
      // assets, price for crypto, equities and commodities. deltaRecent is
      // derived from the same series.
      const seedIndex = index + category.length;
      const history =
        seed.price !== undefined
          ? priceHistory(seed.price, seed.swingRatio ?? PRICE_SWING_RATIO, seedIndex)
          : mockSparkline(seed.yield ?? 0, seedIndex, HISTORY_LENGTH);
      combined.push({ ...buildMockAsset(seed, category, index, history.slice(-SPARKLINE_LENGTH)), historyPoints: history });
    }
  }
  return combined;
}
