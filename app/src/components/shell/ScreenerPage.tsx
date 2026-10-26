import { useMemo } from 'react';
import { Slider } from '@astryxdesign/core/Slider';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import {
  DEFAULT_CRITERIA,
  MARKET_CAP_TIERS,
  RISK_BOUNDS,
  YIELD_BOUNDS,
  applyCriteria,
  availableJurisdictions,
  categoriesIn,
  getScreenerAssets,
  type ScreenerCriteria,
} from '../../engine/screener';
import { CATEGORY_LABELS } from '../../engine/assetDiscoveryMock';
import { usePageStore } from '../../engine/stores/pageStore';
import { PageShell } from './PageShell';
import { PageSection } from './PageSection';
import { EntityAssetTable } from './EntityAssetTable';
import styles from './ScreenerPage.module.css';

const PAGE_UI_KEY = 'screener';

// The universe is fixed for the session, so it is built once.
const allAssets = getScreenerAssets();
const categories = categoriesIn(allAssets);
const jurisdictions = availableJurisdictions(allAssets);
const riskCoverage = allAssets.filter((row) => row.riskScore !== undefined).length;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isCriteria(value: unknown): value is ScreenerCriteria {
  return (
    typeof value === 'object' &&
    value !== null &&
    'categories' in value && isStringArray(value.categories) &&
    'yieldMin' in value && typeof value.yieldMin === 'number' &&
    'yieldMax' in value && typeof value.yieldMax === 'number' &&
    'marketCapMin' in value && typeof value.marketCapMin === 'number' &&
    'riskMax' in value && typeof value.riskMax === 'number' &&
    'jurisdictions' in value && isStringArray(value.jurisdictions)
  );
}

const labelFor = (category: string) => CATEGORY_LABELS[category] ?? category;

// Screener (2026-10-25, nav consolidation order): Discover's category filter
// generalized — yield range, market cap, risk score, category, jurisdiction —
// over the same assets Discover shows, results in the same category-aware
// table (EntityAssetTable). No new architecture: the criteria and filtering
// live in engine/screener.ts, this page is controls + a table. Criteria
// persist in pageUiState so coming back from an asset's detail page keeps the
// screen. A row without a value for an active criterion never matches it —
// risk score and jurisdiction exist only for the tracked issuers, and none
// is invented for the rest; the note under the controls says so.
export function ScreenerPage() {
  const storedCriteria = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.criteria);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const criteria = isCriteria(storedCriteria) ? storedCriteria : DEFAULT_CRITERIA;
  const update = (patch: Partial<ScreenerCriteria>) => setPageUiState(PAGE_UI_KEY, { criteria: { ...criteria, ...patch } });

  const results = useMemo(() => applyCriteria(allAssets, criteria), [criteria]);
  const isDefault = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);
  const [onlyCategory] = criteria.categories.length === 1 ? criteria.categories : [];

  return (
    <PageShell title="Screener" scrollRestoreKey={PAGE_UI_KEY}>
      <PageSection
        title="Criteria"
        actions={<Button label="Reset" variant="ghost" size="sm" isDisabled={isDefault} onClick={() => update(DEFAULT_CRITERIA)} />}
      >
        <div className={styles.criteria}>
          <div className={styles.field}>
            <Text type="label">Category</Text>
            <ToggleButtonGroup label="Category" type="multiple" value={criteria.categories} onChange={(value) => update({ categories: value })}>
              {categories.map((category) => (
                <ToggleButton key={category} value={category} label={labelFor(category)}>
                  {labelFor(category)}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
          <Slider
            label={`Yield · ${criteria.yieldMin.toFixed(1)}% – ${criteria.yieldMax.toFixed(1)}%`}
            min={YIELD_BOUNDS.min}
            max={YIELD_BOUNDS.max}
            step={0.1}
            value={[criteria.yieldMin, criteria.yieldMax]}
            onChange={([yieldMin, yieldMax]: [number, number]) => update({ yieldMin, yieldMax })}
            valueDisplay="none"
          />
          <Slider
            label={`Risk score (RiskLens, lower is safer) · ${criteria.riskMax >= RISK_BOUNDS.max ? 'Any' : `≤ ${criteria.riskMax}`}`}
            min={RISK_BOUNDS.min}
            max={RISK_BOUNDS.max}
            step={1}
            value={criteria.riskMax}
            onChange={(riskMax: number) => update({ riskMax })}
            valueDisplay="none"
          />
          <div className={styles.field}>
            <Text type="label">Market cap</Text>
            <ToggleButtonGroup
              label="Market cap"
              type="single"
              value={String(criteria.marketCapMin)}
              onChange={(value) => value !== null && update({ marketCapMin: Number(value) })}
            >
              {MARKET_CAP_TIERS.map((tier) => (
                <ToggleButton key={tier.value} value={String(tier.value)} label={tier.label}>
                  {tier.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
          <div className={styles.field}>
            <Text type="label">Jurisdiction</Text>
            <ToggleButtonGroup label="Jurisdiction" type="multiple" value={criteria.jurisdictions} onChange={(value) => update({ jurisdictions: value })}>
              {jurisdictions.map((jurisdiction) => (
                <ToggleButton key={jurisdiction} value={jurisdiction} label={jurisdiction}>
                  {jurisdiction}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        </div>
        <Text type="supporting" color="secondary">
          Yield and market cap apply wherever the asset has one. Risk score and jurisdiction are authored for the {riskCoverage} tracked
          issuers only — assets without one don't match those filters.
        </Text>
      </PageSection>
      <PageSection title="Results" source={`${results.length} of ${allAssets.length} assets`}>
        <EntityAssetTable assets={results.map((row) => row.asset)} onOpenDetail={openEntityDetail} {...(onlyCategory !== undefined ? { category: onlyCategory } : {})} />
      </PageSection>
    </PageShell>
  );
}
