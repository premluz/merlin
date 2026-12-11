import type { TableDataSet } from '../../contracts/data';
import { assetCell, formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';
import { computeExposure, type ExposureSlice } from './exposure';
import { breachNotes } from './riskLimits';
import type { PortfolioDataInput } from './portfolioSceneData';

// What a holder would want to be told on opening the page: worked out here,
// in the browser, from lists the page has already loaded. Nothing is written
// by a model, so every figure is the same one the panels below show.
export const BRIEF_LIMITS = { movePct: 5, earningsDays: 7, movers: 4, reports: 3 } as const;

const PERCENT = 100;
const MS_PER_DAY = 86_400_000;
const DAY_LENGTH = 'YYYY-MM-DD'.length;
const REPORT_DATE = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

type Row = TableDataSet['rows'][number];

interface Move { slice: ExposureSlice; pct: number; money: number }

/** What a value's own 24h change was worth in money: the value now against the value before it. */
export const dayMoney = (value: number, changePct: number): number => value - value / (1 + changePct / PERCENT);

// A symbol held in two accounts is one move: the slice's members share a
// price, so the first member's change is the symbol's.
function moveOf(slice: ExposureSlice): Move | null {
  const pct = slice.members[0]?.match?.changePct;
  if (pct === null || pct === undefined || pct <= -PERCENT || Math.abs(pct) < BRIEF_LIMITS.movePct) return null;
  return { slice, pct, money: dayMoney(slice.value, pct) };
}

function moverRows(positions: readonly ExposureSlice[], linkAssets: boolean): Row[] {
  return positions
    .flatMap((slice) => moveOf(slice) ?? [])
    .sort((a, b) => Math.abs(b.money) - Math.abs(a.money))
    .slice(0, BRIEF_LIMITS.movers)
    .flatMap(({ slice, pct, money }) => {
      const holding = slice.members[0];
      return holding === undefined ? [] : [{ subject: assetCell(holding, linkAssets), detail: `${formatSignedPercent(pct)} today, ${formatSignedMoney(money)} on your position` }];
    });
}

function dayNumber(isoDay: string): number {
  const time = Date.parse(`${isoDay}T00:00:00Z`);
  if (Number.isNaN(time)) throw new Error(`portfolioBrief: "${isoDay}" is not a YYYY-MM-DD day`);
  return Math.round(time / MS_PER_DAY);
}

function reportRows({ holdings, market, linkAssets }: PortfolioDataInput, today: string): Row[] {
  const byAssetId = new Map(holdings.flatMap((holding) => (holding.match === null ? [] : [[holding.match.assetId, holding] as const])));
  const from = dayNumber(today);
  return market.earnings
    .filter((event) => {
      const ahead = dayNumber(event.date) - from;
      return ahead >= 0 && ahead <= BRIEF_LIMITS.earningsDays;
    })
    .slice(0, BRIEF_LIMITS.reports)
    .map((event) => {
      const holding = byAssetId.get(event.id);
      const when = REPORT_DATE.format(new Date(`${event.date}T00:00:00Z`));
      return {
        subject: holding === undefined ? event.symbol : assetCell(holding, linkAssets),
        detail: `Reports earnings ${when}${event.time === undefined ? '' : `, ${event.time.toLowerCase()}`}`,
      };
    });
}

/**
 * Limits crossed, the day's large moves, and reports due soon, in that order.
 * `asOf` is the ISO time the prices are from. Null when nothing is priced:
 * there is then nothing to read a change against.
 */
export function briefDataSet(input: PortfolioDataInput, asOf: string): TableDataSet | null {
  const exposure = computeExposure(input.holdings, input.market.sectors);
  if (exposure.total <= 0) return null;
  const rows: Row[] = [
    ...breachNotes(exposure).map((note) => ({ subject: 'Limit crossed', detail: note })),
    ...moverRows(exposure.positions, input.linkAssets),
    ...reportRows(input, asOf.slice(0, DAY_LENGTH)),
  ];
  // The quiet line claims only what was checked: a missing earnings list is
  // indistinguishable from an empty one here, so reports are not mentioned.
  const quiet: Row = { subject: 'Nothing to flag', detail: `No holding moved ${BRIEF_LIMITS.movePct}% or more today and no limit is crossed` };
  return {
    kind: 'table',
    columns: [
      { key: 'subject', label: 'Subject', type: 'entity' },
      { key: 'detail', label: 'What changed', type: 'string' },
    ],
    rows: rows.length === 0 ? [quiet] : rows,
  };
}
