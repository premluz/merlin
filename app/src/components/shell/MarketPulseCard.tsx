import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Avatar } from '@astryxdesign/core/Avatar';
import { AvatarGroup } from '@astryxdesign/core/AvatarGroup';
import { VStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { StatusTag } from '../nodes/StatusTag';
import { assetLogoSrc } from '../nodes/AssetLogo';
import { TrendDelta } from '../nodes/TrendDelta';
import { findMarketAsset } from '../../engine/assetDiscovery';
import styles from './MarketPulseCard.module.css';

export interface MarketPulseItem {
  id: string;
  headline: string;
  stake: string;
  intent: string;
  module: string;
  persona?: 'analyst' | 'risk-officer';
  entities?: { id: string; ticker: string }[];
  daysAgo: number;
  time: string;
}

const MODULE_LABEL: Record<string, string> = {
  discover: 'Discover',
  research: 'Research',
  investigate: 'Investigate',
  portfolio: 'Portfolio',
};

const PERSONA_LABEL: Record<NonNullable<MarketPulseItem['persona']>, string> = {
  analyst: 'Analyst',
  'risk-officer': 'Risk officer',
};

// Feed row (2026-11-06, direct order; reference: a "What's happening" event
// feed, layout only). Deliberately quiet: no card chrome of its own (the
// pane and hairlines live in MarketPulseFeed), no title icon, a plain
// meta line instead of chips. Left: the related entities' marks as a
// stacked Avatar group (Astryx's AvatarGroup — the same overlapping-circle
// shape as an AI chat's sources stack) over their tickers; middle:
// time between the two (logo | time | title, direct order 2026-11-07);
// headline + stake + meta; right: each ticker's recent delta. Tickers are
// authored in marketPulse.json (no symbol exists on these entities).
// Register law still holds (node-vocabulary.md Shell section: Surfaced and
// Investigated never share a row style): a surfaced row's stake keeps the
// voice face; an investigated one drops to the UI face and gains the
// "Investigated" tag.
export function MarketPulseCard({
  item,
  isInvestigated,
  onSelect,
}: {
  item: MarketPulseItem;
  isInvestigated: boolean;
  onSelect: () => void;
}) {
  const entities = item.entities ?? [];
  const deltas = entities.flatMap((entity) => {
    const asset = findMarketAsset(entity.id);
    return asset ? [{ ticker: entity.ticker, value: asset.deltaRecent }] : [];
  });
  const meta = [MODULE_LABEL[item.module], item.persona ? PERSONA_LABEL[item.persona] : undefined]
    .filter(Boolean)
    .join(' · ');
  return (
    <ClickableCard
      label={isInvestigated ? `Open ${item.headline}` : item.headline}
      variant="default"
      className={`cardPad ${styles.row ?? ''}`}
      padding={4}
      onClick={onSelect}
    >
      <div className={entities.length > 0 ? styles.grid : styles.gridPlain}>
        {entities.length > 0 && (
          <VStack gap={2} className={styles.entities}>
            <AvatarGroup size="small" aria-label="Related assets" className={styles.stack ?? ''}>
              {entities.map((entity) => {
                const logoSrc = assetLogoSrc(entity.id);
                return logoSrc !== undefined ? (
                  <Avatar key={entity.id} src={logoSrc} name={entity.ticker} />
                ) : (
                  <Avatar key={entity.id} name={entity.ticker} />
                );
              })}
            </AvatarGroup>
            <Text type="supporting" color="secondary">
              {entities.map((entity) => entity.ticker).join(' · ')}
            </Text>
          </VStack>
        )}
        <Text type="supporting" color="secondary" hasTabularNumbers className={styles.time}>
          {item.time}
        </Text>
        <VStack gap={2} className={styles.body}>
          <Text type="body" weight="medium">
            {item.headline}
          </Text>
          <Text type="body" color="secondary" className={isInvestigated ? undefined : styles.voice}>
            {item.stake}
          </Text>
          <div className={styles.meta}>
            <Text type="supporting" color="secondary">
              {meta}
            </Text>
            {isInvestigated && <StatusTag label="Investigated" tone="ok" />}
          </div>
        </VStack>
        {deltas.length > 0 && (
          <div className={styles.deltas}>
            {deltas.map((delta) => (
              <div key={delta.ticker} className={styles.delta}>
                <Text type="supporting" color="secondary">
                  {delta.ticker}
                </Text>
                <TrendDelta value={delta.value} />
              </div>
            ))}
          </div>
        )}
      </div>
    </ClickableCard>
  );
}
