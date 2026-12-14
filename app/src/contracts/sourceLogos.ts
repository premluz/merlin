// Real brand marks for the mocked data sources (universe/sources.json and
// universe/dataSourceCatalog.json), sourced from github.com/gilbarbara/logos
// (CC0-1.0) and served from app/public/logos/sources/. Listed explicitly
// because public/ sits outside Vite's module graph; kept in contracts/ so
// both engine/ (newsEnrichment) and components/ (DataSourcesView, SourceStack)
// share one map without inverting layer dependencies.

const CONNECTED_SOURCE_LOGOS: ReadonlyArray<readonly [string, string]> = [
  ['MarketTape', 'prometheus.svg'],
  ['IssuerRegistry', 'vault-icon.svg'],
  ['LedgerWatch', 'graphql.svg'],
  ['CompliancePulse', 'snyk.svg'],
  ['CustodyGrid', 'kubernetes.svg'],
  ['RiskLens', 'new-relic-icon.svg'],
  ['PortfolioAtlas', 'airtable.svg'],
  ['MeridianFeed', 'kafka-icon.svg'],
];

const CATALOG_SOURCE_LOGOS: ReadonlyArray<readonly [string, string, string]> = [
  ['open-yield', 'OpenYield', 'supabase-icon.svg'],
  ['sanctions-watch', 'SanctionsWatch', 'launchdarkly-icon.svg'],
  ['chain-pulse', 'ChainPulse', 'temporal-icon.svg'],
  ['eu-filing-hub', 'EUFilingHub', 'confluence.svg'],
  ['macro-lens', 'MacroLens', 'looker-icon.svg'],
  ['news-graph', 'NewsGraph', 'segment-icon.svg'],
];

export const MOCK_SOURCE_LOGOS: ReadonlyMap<string, string> = new Map([
  ...CONNECTED_SOURCE_LOGOS,
  ...CATALOG_SOURCE_LOGOS.flatMap(([id, name, file]) => [
    [id, file] as const,
    [name, file] as const,
  ]),
]);

export function mockSourceLogoSrc(idOrName: string): string | undefined {
  const file = MOCK_SOURCE_LOGOS.get(idOrName);
  return file === undefined ? undefined : `/logos/sources/${file}`;
}
