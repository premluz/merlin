import { test, expect } from '@playwright/test';

// One baseline per node's Happy story across the 3 registered Meridian
// themes (default | ops-dark | glass) — reviewed once at creation per the
// merlin-new-node skill, diff-only from here.
const NODE_STORIES = [
  'nodes-scenegrid--happy',
  'nodes-panel--happy',
  'nodes-metric--happy',
  'nodes-metricgrid--happy',
  'nodes-datatable--happy',
  'nodes-timeseries--happy',
  'nodes-timeseries--combo',
  'nodes-timeseries--bar-variant',
  'nodes-textblock--happy',
  'nodes-statustag--happy',
  'nodes-recommendation--happy',
  'nodes-entityheader--happy',
  'nodes-filtersummary--happy',
  'nodes-entitygraph--happy',
  'nodes-geopanel--happy',
  'nodes-signalfeed--happy',
  'nodes-comparison--happy',
  'nodes-confidencemeter--happy',
  'nodes-concentrationmap--happy',
  'nodes-scenesummary--happy',
  'nodes-ringgauge--happy',
  'nodes-ringgauge--breach',
  'nodes-limitsummary--happy',
  'nodes-dashboardlayout--two-columns',
  'nodes-dashboardlayout--three-columns',
  'nodes-dashboardlayout--four-columns',
  'nodes-statusgrid--happy',
  'nodes-ringchart--happy',
  'nodes-newsfeed--happy',
  'nodes-analystconsensus--happy',
  'nodes-assetpriceheader--happy',
  'nodes-earningshistorychart--happy',
  'nodes-pricemovementtimeline--happy',
  'nodes-airationalerail--happy',
  'nodes-trendchart--happy',
  'nodes-trendchart--bar',
  'nodes-trendchart--with-price-header',
  // Phase 37: every commentary variant and state.
  'nodes-commentary--inline-note',
  'nodes-commentary--summary',
  'nodes-commentary--finding',
  'nodes-commentary--quiet',
  'nodes-commentary--generating',
  'nodes-commentary--stale',
  'nodes-commentary--no-source',
  'nodes-keyissuescard--happy',
  // 2026-12-05: citations as a publisher-icon stack with a count.
  'nodes-sourcestack--happy',
  'nodes-sourcestack--single',
  'nodes-riskreturnscatter--happy',
  'nodes-assettrendcard--happy',
  // Phase 30: node stories that had no baseline, plus the new UnequalRow and WithSeverity states.
  'nodes-assetcardgrid--happy',
  'nodes-trenddelta--price-up',
  'nodes-trenddelta--price-down',
  'nodes-trenddelta--price-flat',
  'nodes-trenddelta--yield-up',
  'nodes-trenddelta--yield-down',
  'nodes-trenddelta--yield-flat',
  'nodes-assetlogo--placeholder',
  'nodes-barseries--happy',
  'nodes-contributionbars--happy',
  'nodes-contributionbars--money-both-ways',
  'nodes-earningsreportlist--happy',
  'nodes-financialstatementchart--happy',
  'nodes-financialsummary--happy',
  'nodes-pricetargetchart--happy',
  'nodes-sentimentradar--happy',
  'nodes-sparkline--happy',
  'nodes-valuationcomparison--happy',
  'nodes-panel--unequal-row',
  'nodes-signalfeed--with-severity',
  // 2026-11-26 review: toned metric and the data-table change column.
  'nodes-metric--toned',
  'nodes-datatable--change-column',
  // 2026-12-03: a metric's qualifier behind an info icon.
  'nodes-metric--with-hint',
  // Phase 31: the portfolio nodes.
  'nodes-valuebridge--happy',
  'nodes-allocationsunburst--happy',
  'nodes-datatable--share-column',
  // Phase 38: a scaled share column with each row's limit marked.
  'nodes-datatable--share-column-with-limit',
  // Phase 38: footer rows (cash, total) set apart after the body.
  'nodes-datatable--with-footer',
  // Phase 32: scene-grid spans.
  'nodes-scenegrid--spanned',
] as const;

const THEMES = ['default', 'ops-dark', 'glass', 'glass-light', 'safe-one'] as const;

for (const storyId of NODE_STORIES) {
  for (const theme of THEMES) {
    test(`${storyId} — ${theme}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`);
      await page.waitForSelector('#storybook-root');
      await expect(page).toHaveScreenshot(`${storyId}-${theme}.png`);
    });
  }
}

// All-rows invariant (Phase 8E): a row that's structurally present but
// visually undiscoverable is the same failure as a dropped row from a
// user's perspective — found live against Aldergate's real, skewed
// holder data (18/12/9/61) at the artifact panel's real, narrow width,
// not a uniform sample (see STATE.md). Every ConcentrationMap cell
// carries an SVG <title> unconditionally, regardless of whether it's
// big enough for visible text — checking title content (never
// size-gated) is what actually proves no row silently lost its identity,
// independent of the separate, already-covered "does it fit" legibility
// concern.
test('concentration-map — every row stays discoverable (all-rows invariant)', async ({ page }) => {
  await page.goto('/iframe.html?id=nodes-concentrationmap--happy&globals=theme:default');
  await page.waitForSelector('#storybook-root');
  const titles = await page.locator('svg title').allTextContents();
  for (const label of ['Meridian Capital Partners', 'Nordkap Pension Trust', 'Rhein Family Office', 'Other holders']) {
    expect(titles.some((t) => t.startsWith(label))).toBe(true);
  }
  expect(titles).toHaveLength(4);
});
