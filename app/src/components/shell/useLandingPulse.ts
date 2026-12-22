import { useMemo } from 'react';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { formatAssetPrice } from '../../engine/formatAssetPrice';
import { useLiveHoldings, valueHoldings, type ValuedHolding } from '../../engine/liveData/liveHoldings';
import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import { marketSentiment } from '../../engine/liveData/marketMovers';
import { computeExposure } from '../../engine/portfolio/exposure';
import { computePortfolioFigures, type PortfolioAccountView } from '../../engine/portfolio/portfolioFigures';
import { buildHeroSeries } from '../../engine/portfolio/portfolioHeroCurve';
import { riskLimitSummary } from '../../engine/portfolio/riskScene';
import { buildSampleAccounts, readSamplePrices } from '../../engine/portfolio/samplePortfolio';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { useImportedHoldingsStore } from '../../engine/stores/importedHoldingsStore';

type DeltaTone = 'up' | 'down' | 'neutral';

export interface LandingTriggerCard {
  id: string;
  eyebrow: string;
  headline: string;
  intent: string;
  isAlert?: boolean;
}

export interface LandingPulseData {
  portfolio: {
    value: string;
    pct: string | null;
    tone: DeltaTone;
    points: { x: string; y: number }[];
  } | null;
  market: {
    label: string;
    scorePct: number;
    advancers: number;
    decliners: number;
  } | null;
  triggers: LandingTriggerCard[];
}

const PERCENT = 100;
const MONTH_LENGTH = 'YYYY-MM'.length;
const MOOD_LABEL = { bullish: 'Bullish', bearish: 'Bearish', neutral: 'Mixed' } as const;

const formatSignedPct = (pct: number): string => `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`;

function breachTrigger(holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): LandingTriggerCard | null {
  const exposure = computeExposure(holdings, sectors);
  if (exposure.total <= 0) return null;
  const breached = riskLimitSummary(exposure).items.find((item) => item.tone === 'alert');
  if (!breached) return null;
  return {
    id: `alert-${breached.label}`,
    eyebrow: 'Alert',
    headline: `${breached.label} over ${breached.max}${breached.unit ?? ''} limit`,
    intent: 'what moved my portfolio today',
    isAlert: true,
  };
}

function marketSnapshot(assets: MarketAsset[]): LandingPulseData['market'] {
  const reading = marketSentiment(assets);
  if (reading === null) return null;
  const mood = MOOD_LABEL[reading.mood];
  const scorePct = Math.round(reading.score * PERCENT);
  return { label: `${mood} · ${scorePct}%`, scorePct, advancers: reading.advancers, decliners: reading.decliners };
}

export function useLandingPulse(): LandingPulseData {
  const dataMode = useDataModeStore((state) => state.dataMode);
  const accounts = useImportedHoldingsStore((state) => state.accounts);
  const isLive = dataMode === 'live';
  const liveMarket = useLiveMarketAssets(isLive);
  const livePositions = useMemo(() => (isLive ? accounts.flatMap((account) => account.positions) : []), [isLive, accounts]);
  const liveHoldings = useLiveHoldings(livePositions);

  return useMemo(() => {
    const triggers: LandingTriggerCard[] = [];
    if (!isLive) {
      const sample = readSamplePrices();
      const views: PortfolioAccountView[] = buildSampleAccounts().map((account) => ({
        label: account.label,
        positions: account.positions,
        holdings: valueHoldings(account.positions, sample.assets),
        ...(account.transactions === undefined ? {} : { transactions: account.transactions }),
      }));
      const holdings = views.flatMap((view) => view.holdings);
      const figures = computePortfolioFigures(views, sample.asOf.slice(0, MONTH_LENGTH));
      const tone: DeltaTone = figures.dayChangePct === null || figures.dayChangePct === 0 ? 'neutral' : figures.dayChangePct > 0 ? 'up' : 'down';
      const breach = breachTrigger(holdings, sample.market.sectors);
      if (breach) triggers.push(breach);
      return {
        portfolio: {
          value: formatAssetPrice(figures.totalValue),
          pct: figures.dayChangePct === null ? null : formatSignedPct(figures.dayChangePct),
          tone,
          points: buildHeroSeries(figures, sample.asOf, '1M'),
        },
        market: marketSnapshot(getMarketAssets()),
        triggers,
      };
    }

    let portfolio: LandingPulseData['portfolio'] = null;
    if (accounts.length > 0 && liveHoldings.remote.status === 'ready') {
      let offset = 0;
      const views: PortfolioAccountView[] = accounts.map((account) => {
        const slice = liveHoldings.holdings.slice(offset, offset + account.positions.length);
        offset += account.positions.length;
        return { label: account.label, positions: account.positions, holdings: slice, ...(account.transactions === undefined ? {} : { transactions: account.transactions }) };
      });
      const asOf = liveHoldings.remote.asOf;
      const figures = computePortfolioFigures(views, asOf.slice(0, MONTH_LENGTH));
      const tone: DeltaTone = figures.dayChangePct === null || figures.dayChangePct === 0 ? 'neutral' : figures.dayChangePct > 0 ? 'up' : 'down';
      portfolio = {
        value: formatAssetPrice(figures.totalValue),
        pct: figures.dayChangePct === null ? null : formatSignedPct(figures.dayChangePct),
        tone,
        points: buildHeroSeries(figures, asOf, '1M'),
      };
      const breach = breachTrigger(liveHoldings.holdings, new Map());
      if (breach) triggers.push(breach);
    }
    const liveAssets = liveMarket.remote.status === 'ready' ? liveMarket.remote.data : [];
    return { portfolio, market: marketSnapshot(liveAssets), triggers };
  }, [isLive, accounts, liveMarket.remote, liveHoldings.remote, liveHoldings.holdings]);
}
