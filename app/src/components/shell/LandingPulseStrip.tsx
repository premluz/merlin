import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import { usePageStore } from '../../engine/stores/pageStore';
import { AssetTrendGlyph } from '../nodes/AssetTrendGlyph';
import type { LandingPulseData } from './useLandingPulse';
import styles from './LandingPulseStrip.module.css';

const BAR_WIDTH = 100;
const BAR_HEIGHT = 4;
const BAR_MID = BAR_HEIGHT / 2;

export function LandingPulseStrip({ pulse, isDisabled }: { pulse: LandingPulseData; isDisabled: boolean }) {
  const setPage = usePageStore((state) => state.setPage);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  if (!pulse.portfolio && !pulse.market) return null;

  return (
    <nav className={styles.row} aria-label="Live workspace overview">
      {pulse.portfolio && (
        <ClickableCard
          label={`Portfolio ${pulse.portfolio.value}`}
          variant="default"
          className={`panelFlat ${styles.pane}`}
          padding={3}
          isDisabled={isDisabled}
          onClick={() => {
            setPageUiState('portfolio', { view: 'overview' });
            setPage('portfolio');
          }}
        >
          <div className={styles.paneInner}>
            <div className={styles.paneMeta}>
              <Text type="supporting" color="secondary">Portfolio</Text>
              <div className={styles.valueRow}>
                <Text type="body" weight="semibold" hasTabularNumbers>{pulse.portfolio.value}</Text>
                {pulse.portfolio.pct !== null && (
                  <Text
                    type="supporting"
                    weight="medium"
                    hasTabularNumbers
                    className={pulse.portfolio.tone === 'up' ? styles.up : pulse.portfolio.tone === 'down' ? styles.down : undefined}
                  >
                    {pulse.portfolio.pct}
                  </Text>
                )}
              </div>
            </div>
            {pulse.portfolio.points.length >= 2 && (
              <div className={styles.sparkWrap} aria-hidden="true">
                <AssetTrendGlyph
                  variant="inline"
                  points={pulse.portfolio.points}
                  isUp={pulse.portfolio.tone === 'neutral' ? undefined : pulse.portfolio.tone === 'up'}
                />
              </div>
            )}
          </div>
        </ClickableCard>
      )}
      {pulse.market && (
        <ClickableCard
          label={`Market ${pulse.market.label}`}
          variant="default"
          className={`panelFlat ${styles.pane}`}
          padding={3}
          isDisabled={isDisabled}
          onClick={() => setPage('market-pulse')}
        >
          <div className={styles.paneInner}>
            <div className={styles.paneMeta}>
              <Text type="supporting" color="secondary">Market</Text>
              <Text type="body" weight="semibold" hasTabularNumbers>{pulse.market.label}</Text>
            </div>
            <div className={styles.breadthWrap}>
              <svg className={styles.breadthBar} viewBox={`0 0 ${BAR_WIDTH} ${BAR_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
                <line className={styles.barDown} x1="0" y1={BAR_MID} x2={BAR_WIDTH} y2={BAR_MID} />
                {pulse.market.scorePct > 0 && <line className={styles.barUp} x1="0" y1={BAR_MID} x2={pulse.market.scorePct} y2={BAR_MID} />}
              </svg>
              <div className={styles.breadthCounts}>
                <Text type="supporting" hasTabularNumbers className={styles.up}>▲ {pulse.market.advancers}</Text>
                <Text type="supporting" hasTabularNumbers className={styles.down}>▼ {pulse.market.decliners}</Text>
              </div>
            </div>
          </div>
        </ClickableCard>
      )}
    </nav>
  );
}
