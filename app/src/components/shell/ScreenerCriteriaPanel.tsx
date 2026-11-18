import type { ReactNode } from 'react';
import { Slider } from '@astryxdesign/core/Slider';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { DEFAULT_CRITERIA, MARKET_CAP_TIERS, RISK_BOUNDS, YIELD_BOUNDS, type ScreenerCriteria } from '../../engine/screener';
import { CATEGORY_LABELS } from '../../engine/assetDiscoveryMock';
import { PageSection } from './PageSection';
import styles from './ScreenerPage.module.css';

interface ScreenerCriteriaPanelProps {
  criteria: ScreenerCriteria;
  onChange: (patch: Partial<ScreenerCriteria>) => void;
  categories: string[];
  jurisdictions: string[];
  /** Footer prose under the controls. */
  note: ReactNode;
  /** Non-null disables the Risk and Jurisdiction controls and shows this beside them. */
  unsourcedNote: string | null;
}

const labelFor = (category: string) => CATEGORY_LABELS[category] ?? category;

// Shared by the demo and live Screener so both read the same criteria. Risk and
// Jurisdiction stay visible but disabled where a source has no such field,
// rather than disappearing (honest controls).
export function ScreenerCriteriaPanel({ criteria, onChange, categories, jurisdictions, note, unsourcedNote }: ScreenerCriteriaPanelProps) {
  const isDefault = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);
  const isUnsourced = unsourcedNote !== null;
  return (
    <PageSection
      title="Criteria"
      actions={<Button label="Reset" variant="ghost" size="sm" isDisabled={isDefault} onClick={() => onChange(DEFAULT_CRITERIA)} />}
    >
      <div className={styles.criteria}>
        <div className={styles.field}>
          <Text type="label">Category</Text>
          <ToggleButtonGroup label="Category" type="multiple" value={criteria.categories} onChange={(value) => onChange({ categories: value })}>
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
          onChange={([yieldMin, yieldMax]: [number, number]) => onChange({ yieldMin, yieldMax })}
          valueDisplay="none"
        />
        <div className={styles.field}>
          <Slider
            label={`Risk score (RiskLens, lower is safer) · ${criteria.riskMax >= RISK_BOUNDS.max ? 'Any' : `≤ ${criteria.riskMax}`}`}
            min={RISK_BOUNDS.min}
            max={RISK_BOUNDS.max}
            step={1}
            value={criteria.riskMax}
            onChange={(riskMax: number) => onChange({ riskMax })}
            valueDisplay="none"
            isDisabled={isUnsourced}
          />
          {isUnsourced ? <Text type="supporting" color="secondary">{unsourcedNote}</Text> : null}
        </div>
        <div className={styles.field}>
          <Text type="label">Market cap</Text>
          <ToggleButtonGroup
            label="Market cap"
            type="single"
            value={String(criteria.marketCapMin)}
            onChange={(value) => value !== null && onChange({ marketCapMin: Number(value) })}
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
          <ToggleButtonGroup
            label="Jurisdiction"
            type="multiple"
            value={criteria.jurisdictions}
            onChange={(value) => onChange({ jurisdictions: value })}
            isDisabled={isUnsourced}
          >
            {jurisdictions.map((jurisdiction) => (
              <ToggleButton key={jurisdiction} value={jurisdiction} label={jurisdiction}>
                {jurisdiction}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {isUnsourced ? <Text type="supporting" color="secondary">{unsourcedNote}</Text> : null}
        </div>
      </div>
      <Text type="supporting" color="secondary">
        {note}
      </Text>
    </PageSection>
  );
}
