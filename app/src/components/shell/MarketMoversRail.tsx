import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Icon } from '@astryxdesign/core/Icon';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { formatAssetPrice } from '../../engine/formatAssetPrice';
import { rankMovers, type MoverList } from '../../engine/liveData/marketMovers';
import { DiscoveryItemRow, type DiscoveryRow } from './DiscoveryItemRow';
import styles from './MarketMoversRail.module.css';

export const RAIL_ROW_COUNT = 4;
const TABS: { value: MoverList; label: string; emptyTitle: string }[] = [
  { value: 'gainers', label: 'Gainers', emptyTitle: 'No gainers right now' },
  { value: 'losers', label: 'Losers', emptyTitle: 'No losers right now' },
  { value: 'active', label: 'Active', emptyTitle: 'No volume reported' },
];

interface MarketMoversRailProps {
  assets: MarketAsset[];
  onOpenDetail: (id: string) => void;
  onSeeAll: () => void;
}

function isMoverList(value: string): value is MoverList {
  return TABS.some((tab) => tab.value === value);
}

function toRow(asset: MarketAsset): DiscoveryRow {
  return {
    id: asset.id,
    name: asset.name,
    detail: asset.symbol ?? asset.type,
    value: formatAssetPrice(asset.price),
    ...(asset.delta24hPercent !== undefined ? { deltaPercent: asset.delta24hPercent } : {}),
    ...(asset.logoUrl !== undefined ? { logoUrl: asset.logoUrl } : {}),
  };
}

// Market Pulse side column (2026-11-29, direct order): today's gainers,
// losers and most-traded over the same live asset list the cards use, with a
// "See all" that opens the Screener. Same toggle row as Discover's categories.
export function MarketMoversRail({ assets, onOpenDetail, onSeeAll }: MarketMoversRailProps) {
  const [list, setList] = useState<MoverList>('gainers');
  const rows = rankMovers(assets, list, RAIL_ROW_COUNT);
  const emptyTitle = TABS.find((tab) => tab.value === list)?.emptyTitle ?? '';
  return (
    <div className={styles.rail}>
      <ToggleButtonGroup label="Market movers" type="single" value={list} onChange={(value) => { if (value !== null && isMoverList(value)) setList(value); }}>
        {TABS.map((tab) => <ToggleButton key={tab.value} value={tab.value} label={tab.label}>{tab.label}</ToggleButton>)}
      </ToggleButtonGroup>
      <Card variant="default" padding={0} className="panelFlat">
        {rows.length === 0 ? (
          <EmptyState title={emptyTitle} />
        ) : (
          <div className={styles.rows}>
            {rows.map((asset) => <DiscoveryItemRow key={asset.id} row={toRow(asset)} onOpenDetail={onOpenDetail} />)}
          </div>
        )}
        <div className={styles.footer}>
          <Button label="See all" variant="ghost" size="sm" endContent={<Icon icon="chevronRight" size="sm" />} onClick={onSeeAll} />
        </div>
      </Card>
    </div>
  );
}
