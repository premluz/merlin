// Real financial media logos served from app/public/logos/sources/ (sourced
// from each publisher's own site icon, 2026-12-19). Keyed by publisher display
// name and domain so demo news, SourceStack citations, and search results share
// one local map without needing a live gateway favicon proxy.
const PUBLISHER_LOGO_FILES: ReadonlyArray<readonly [string, string]> = [
  ['Reuters', 'reuters.png'],
  ['reuters.com', 'reuters.png'],
  ['Bloomberg', 'bloomberg.png'],
  ['bloomberg.com', 'bloomberg.png'],
  ['Financial Times', 'ft.png'],
  ['FT', 'ft.png'],
  ['ft.com', 'ft.png'],
  ['CNBC', 'cnbc.png'],
  ['cnbc.com', 'cnbc.png'],
  ['Wall Street Journal', 'wsj.png'],
  ['WSJ', 'wsj.png'],
  ['wsj.com', 'wsj.png'],
  ["Barron's", 'barrons.png'],
  ['Barrons', 'barrons.png'],
  ['barrons.com', 'barrons.png'],
  ['MarketWatch', 'marketwatch.png'],
  ['marketwatch.com', 'marketwatch.png'],
  ['CoinDesk', 'coindesk.png'],
  ['coindesk.com', 'coindesk.png'],
  ['The Block', 'theblock.png'],
  ['theblock.co', 'theblock.png'],
  ['Yahoo Finance', 'yahoo-finance.png'],
  ['Yahoo', 'yahoo-finance.png'],
  ['finance.yahoo.com', 'yahoo-finance.png'],
  ['Seeking Alpha', 'seekingalpha.png'],
  ['SeekingAlpha', 'seekingalpha.png'],
  ['seekingalpha.com', 'seekingalpha.png'],
  ['Benzinga', 'benzinga.png'],
  ['benzinga.com', 'benzinga.png'],
  ['Investopedia', 'investopedia.png'],
  ['investopedia.com', 'investopedia.png'],
  ['SEC', 'sec.png'],
  ['sec.gov', 'sec.png'],
  ["Moody's", 'moodys.png'],
  ['moodys.com', 'moodys.png'],
];

export const MOCK_SOURCE_LOGOS: ReadonlyMap<string, string> = new Map(PUBLISHER_LOGO_FILES);

export function mockSourceLogoSrc(idOrName: string): string | undefined {
  const file = MOCK_SOURCE_LOGOS.get(idOrName);
  return file === undefined ? undefined : `/logos/sources/${file}`;
}
