#!/usr/bin/env node
// Writes the sample portfolio as the files a broker would hand over, so the
// app loads it through the same parsers as a real import:
//   universe/fixtures/sample-portfolio.ibkr-flex.xml  positions + trades + cash (IBKR Activity Flex Query)
//   universe/fixtures/sample-portfolio.positions.csv  crypto positions (generic positions CSV)
//   universe/fixtures/sample-portfolio.prices.json    illustrative prices for demo mode
//   universe/fixtures/sample-portfolio.retirement.csv a second account, offered as a download in the
//                                                     import dialog so a visitor can try the import flow
// Everything derives from EVENTS and PRICES below, so positions always equal
// the replayed trades. Prices are illustrative, not market data. Deterministic:
// no clock, no Math.random. Run: node app/scripts/generate-sample-portfolio.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'universe', 'fixtures');
const ACCOUNT = 'U-SAMPLE';
const AS_OF = '2026-11-20';
const COMMISSION = 1;
const WITHHOLDING_RATE = 0.15;

// Illustrative, like the prices: [symbol, trailing dividend yield %, next report date, timing, EPS estimate]
const OUTLOOK = [
  ['MSFT', 0.71, '2027-01-27', 'After market close', 3.42],
  ['AAPL', 0.40, '2027-01-28', 'After market close', 2.61],
  ['NVDA', 0.02, '2027-02-24', 'After market close', 1.18],
  ['JPM', 1.99, '2027-01-13', 'Before market open', 5.05],
  ['COST', 0.51, '2026-12-10', 'After market close', 4.28],
  ['LLY', 0.76, '2027-02-04', 'Before market open', 6.90],
  ['XOM', 3.47, '2027-01-29', 'Before market open', 1.84],
  ['AMZN', 0, '2027-01-28', 'After market close', 1.92],
  ['GOOGL', 0.29, '2027-02-02', 'After market close', 2.55],
];
// [symbol, name, sector, illustrative price, 24h %, 7d %]
const EQUITIES = [
  ['MSFT', 'Microsoft Corporation', 'Technology', 512.4, 0.62, 2.1],
  ['AAPL', 'Apple Inc.', 'Technology', 268.15, -0.41, 1.3],
  ['NVDA', 'NVIDIA Corporation', 'Technology', 171.3, 1.84, 4.6],
  ['JPM', 'JPMorgan Chase & Co.', 'Financials', 301.75, 0.27, -0.8],
  ['COST', 'Costco Wholesale Corporation', 'Consumer Staples', 1012.6, -0.18, 0.9],
  ['LLY', 'Eli Lilly and Company', 'Health Care', 786.2, -1.12, -3.4],
  ['XOM', 'Exxon Mobil Corporation', 'Energy', 118.9, 0.54, 1.7],
  ['AMZN', 'Amazon.com, Inc.', 'Consumer Discretionary', 244.8, 0.93, 2.8],
  ['GOOGL', 'Alphabet Inc.', 'Communication Services', 291.35, 0.36, 1.1],
];
// [symbol, name, CoinGecko id, illustrative price, 24h %, 7d %, quantity, average cost]
const CRYPTO = [
  ['BTC', 'Bitcoin', 'bitcoin', 58462, -6.02, -9.4, 0.35, 52100],
  ['ETH', 'Ethereum', 'ethereum', 1603.84, -9.02, -14.1, 4.2, 2140],
  ['SOL', 'Solana', 'solana', 73.56, 0.21, -5.3, 60, 96.4],
];

// [symbol, name, quantity, average cost]: stocks the sample above does not hold,
// so importing this file adds a visibly new account rather than duplicates.
const RETIREMENT = [
  ['V', 'Visa Inc.', 18, 341.2],
  ['MA', 'Mastercard Incorporated', 8, 548.75],
  ['PG', 'Procter & Gamble Company', 40, 158.3],
  ['JNJ', 'Johnson & Johnson', 30, 196.4],
  ['HD', 'Home Depot, Inc.', 12, 371.9],
  ['WMT', 'Walmart Inc.', 55, 97.15],
];

const buy = (date, symbol, quantity, price) => ({ date, type: 'BUY', symbol, quantity, price });
const sell = (date, symbol, quantity, price) => ({ date, type: 'SELL', symbol, quantity, price });
const cash = (date, type, amount, symbol) => ({ date, type, amount, symbol });
const dividend = (date, symbol, perShare) => ({ date, type: 'DIVIDEND', symbol, perShare });

const EVENTS = [
  cash('2026-01-05', 'Deposits & Withdrawals', 40000),
  buy('2026-01-06', 'MSFT', 20, 478.2), buy('2026-01-06', 'AAPL', 30, 241.6), buy('2026-01-06', 'JPM', 25, 249.3),
  cash('2026-02-03', 'Deposits & Withdrawals', 5000), buy('2026-02-04', 'NVDA', 40, 134.85),
  cash('2026-02-05', 'Broker Interest Received', 6.42),
  dividend('2026-02-12', 'AAPL', 0.26), dividend('2026-03-12', 'MSFT', 0.91),
  cash('2026-03-02', 'Deposits & Withdrawals', 2500), buy('2026-03-03', 'COST', 4, 948.5),
  cash('2026-03-31', 'Other Fees', -4.5),
  cash('2026-04-01', 'Deposits & Withdrawals', 2500), buy('2026-04-02', 'LLY', 5, 822.4),
  dividend('2026-04-30', 'JPM', 1.5),
  sell('2026-05-11', 'NVDA', 15, 161.2),
  dividend('2026-05-14', 'AAPL', 0.27), dividend('2026-05-15', 'COST', 1.3),
  cash('2026-06-01', 'Deposits & Withdrawals', 2500), buy('2026-06-02', 'XOM', 30, 111.75),
  dividend('2026-06-11', 'MSFT', 0.91), dividend('2026-06-10', 'LLY', 1.5),
  cash('2026-06-30', 'Other Fees', -4.5),
  dividend('2026-07-31', 'JPM', 1.5),
  sell('2026-08-18', 'JPM', 10, 288.6),
  dividend('2026-08-13', 'AAPL', 0.27), dividend('2026-09-10', 'XOM', 1.03),
  cash('2026-09-01', 'Deposits & Withdrawals', 3000), buy('2026-09-02', 'AMZN', 20, 229.4),
  dividend('2026-09-10', 'MSFT', 0.91), cash('2026-09-30', 'Other Fees', -4.5),
  cash('2026-10-14', 'Deposits & Withdrawals', -2000),
  dividend('2026-10-30', 'JPM', 1.5),
  buy('2026-11-04', 'GOOGL', 30, 279.9),
  dividend('2026-11-12', 'AAPL', 0.27),
].sort((a, b) => a.date.localeCompare(b.date));

const round = (value, digits = 2) => Number(value.toFixed(digits));
const compact = (date) => date.replaceAll('-', '');
const escapeXml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const attrs = (record) => Object.entries(record).map(([key, value]) => `${key}="${escapeXml(value)}"`).join(' ');
const nameOf = (symbol) => EQUITIES.find((row) => row[0] === symbol)?.[1].toUpperCase() ?? symbol;

// FIFO lots per symbol, as IBKR's fifoPnlRealized and costBasisPrice use.
const lots = new Map();
const trades = [];
const cashRows = [];
let balance = 0;

function spend(date, amount, what) {
  balance = round(balance + amount);
  if (balance < 0) throw new Error(`sample portfolio: cash goes negative (${balance}) on ${date} at ${what}`);
}

function closeLots(symbol, quantity) {
  const open = lots.get(symbol) ?? [];
  let remaining = quantity;
  let cost = 0;
  while (remaining > 0) {
    const lot = open[0];
    if (lot === undefined) throw new Error(`sample portfolio: selling ${quantity} ${symbol} without enough shares`);
    const taken = Math.min(lot.quantity, remaining);
    cost += taken * lot.unitCost;
    lot.quantity -= taken;
    remaining -= taken;
    if (lot.quantity === 0) open.shift();
  }
  return cost;
}

for (const event of EVENTS) {
  if (event.type === 'BUY' || event.type === 'SELL') {
    const signed = event.type === 'BUY' ? event.quantity : -event.quantity;
    const proceeds = round(-signed * event.price);
    const netCash = round(proceeds - COMMISSION);
    let realized = 0;
    if (event.type === 'BUY') {
      lots.set(event.symbol, [...(lots.get(event.symbol) ?? []), { quantity: event.quantity, unitCost: -netCash / event.quantity }]);
    } else {
      realized = round(netCash - closeLots(event.symbol, event.quantity));
    }
    spend(event.date, netCash, `${event.type} ${event.symbol}`);
    trades.push({
      accountId: ACCOUNT, currency: 'USD', fxRateToBase: 1, assetCategory: 'STK', symbol: event.symbol, description: nameOf(event.symbol),
      tradeDate: compact(event.date), dateTime: `${compact(event.date)};103000`, quantity: signed, tradePrice: event.price, proceeds,
      ibCommission: -COMMISSION, ibCommissionCurrency: 'USD', netCash, buySell: event.type, fifoPnlRealized: realized, levelOfDetail: 'EXECUTION',
    });
  } else if (event.type === 'DIVIDEND') {
    const held = (lots.get(event.symbol) ?? []).reduce((sum, lot) => sum + lot.quantity, 0);
    if (held === 0) throw new Error(`sample portfolio: dividend on ${event.symbol} with no shares on ${event.date}`);
    const gross = round(held * event.perShare);
    const tax = round(-gross * WITHHOLDING_RATE);
    const label = `${event.symbol} CASH DIVIDEND USD ${event.perShare} PER SHARE`;
    spend(event.date, gross + tax, `dividend ${event.symbol}`);
    cashRows.push({ type: 'Dividends', amount: gross, symbol: event.symbol, description: `${label} (Ordinary Dividend)`, date: event.date });
    cashRows.push({ type: 'Withholding Tax', amount: tax, symbol: event.symbol, description: `${label} - US TAX`, date: event.date });
  } else {
    spend(event.date, event.amount, event.type);
    cashRows.push({ type: event.type, amount: event.amount, symbol: '', description: event.type.toUpperCase(), date: event.date });
  }
}

const positions = EQUITIES.flatMap(([symbol, name, , price]) => {
  const open = lots.get(symbol) ?? [];
  const quantity = open.reduce((sum, lot) => sum + lot.quantity, 0);
  if (quantity === 0) return [];
  const costMoney = open.reduce((sum, lot) => sum + lot.quantity * lot.unitCost, 0);
  return [{
    accountId: ACCOUNT, currency: 'USD', fxRateToBase: 1, assetCategory: 'STK', symbol, description: name.toUpperCase(), multiplier: 1,
    reportDate: compact(AS_OF), position: quantity, markPrice: price, positionValue: round(quantity * price),
    costBasisPrice: round(costMoney / quantity, 6), costBasisMoney: round(costMoney), side: 'Long', levelOfDetail: 'SUMMARY',
  }];
});

const cashXml = cashRows.map((row) => attrs({
  accountId: ACCOUNT, currency: 'USD', fxRateToBase: 1, symbol: row.symbol, description: row.description, dateTime: compact(row.date),
  settleDate: compact(row.date), amount: row.amount, type: row.type, reportDate: compact(row.date), levelOfDetail: 'DETAIL',
}));
const xml = [
  '<FlexQueryResponse queryName="Sample Activity" type="AF">',
  '<FlexStatements count="1">',
  `<FlexStatement accountId="${ACCOUNT}" fromDate="20260101" toDate="${compact(AS_OF)}" period="YearToDate" whenGenerated="${compact(AS_OF)};180000">`,
  '<OpenPositions>', ...positions.map((row) => `<OpenPosition ${attrs(row)} />`), '</OpenPositions>',
  '<Trades>', ...trades.map((row) => `<Trade ${attrs(row)} />`), '</Trades>',
  '<CashTransactions>', ...cashXml.map((row) => `<CashTransaction ${row} />`), '</CashTransactions>',
  '</FlexStatement>', '</FlexStatements>', '</FlexQueryResponse>', '',
].join('\n');

const csv = [
  'Symbol,Name,Quantity,Average Cost,Currency,Asset Class',
  ...CRYPTO.map(([symbol, name, , , , , quantity, cost]) => `${symbol},${name},${quantity},${cost},USD,Crypto`),
  '',
].join('\n');

const retirementCsv = [
  'Symbol,Name,Quantity,Average Cost,Currency,Asset Class',
  ...RETIREMENT.map(([symbol, name, quantity, cost]) => `${symbol},"${name}",${quantity},${cost},USD,Stock`),
  '',
].join('\n');

// Seven daily points that walk from the 7-day-ago price to today's, with a
// fixed per-symbol wobble so the lines are not ruler-straight.
function sparkline(symbol, price, changePct7d) {
  const start = price / (1 + changePct7d / 100);
  const seed = [...symbol].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return Array.from({ length: 7 }, (_, index) => {
    const wobble = index === 0 || index === 6 ? 0 : Math.sin(seed + index * 2.1) * price * 0.006;
    const day = String(14 + index).padStart(2, '0');
    return { t: `2026-11-${day}T21:00:00Z`, price: round(start + ((price - start) * index) / 6 + wobble, 4) };
  });
}
const asset = (id, symbol, name, assetClass, price, changePct24h, changePct7d) =>
  ({ id, symbol, name, assetClass, price, changePct24h, changePct7d, sparkline: sparkline(symbol, price, changePct7d) });
const prices = {
  asOf: `${AS_OF}T21:00:00Z`,
  note: 'Illustrative prices for the sample portfolio. Not market data.',
  assets: [
    ...EQUITIES.map(([symbol, name, , price, day, week]) => asset(`us-${symbol.toLowerCase()}`, symbol, name, 'equity-token', price, day, week)),
    ...CRYPTO.map(([symbol, name, id, price, day, week]) => asset(id, symbol, name, 'crypto-native', price, day, week)),
  ],
  sectors: Object.fromEntries(EQUITIES.map(([symbol, , sector]) => [symbol, sector])),
  dividendYieldPct: Object.fromEntries(OUTLOOK.map(([symbol, yieldPct]) => [symbol, yieldPct])),
  earnings: OUTLOOK.map(([symbol, , date, time, epsEstimate]) => ({ id: `us-${symbol.toLowerCase()}`, symbol, date, time, epsEstimate })).sort((a, b) => a.date.localeCompare(b.date)),
};

writeFileSync(join(OUT_DIR, 'sample-portfolio.ibkr-flex.xml'), xml);
writeFileSync(join(OUT_DIR, 'sample-portfolio.positions.csv'), csv);
writeFileSync(join(OUT_DIR, 'sample-portfolio.retirement.csv'), retirementCsv);
writeFileSync(join(OUT_DIR, 'sample-portfolio.prices.json'), `${JSON.stringify(prices, null, 2)}\n`);
console.log(`sample portfolio: ${positions.length} stock positions, ${trades.length} trades, ${cashRows.length} cash rows, closing cash ${balance}`);
