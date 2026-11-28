import { CheckboxList, CheckboxListItem } from '@astryxdesign/core/CheckboxList';
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList';
import { Slider } from '@astryxdesign/core/Slider';
import styles from './ScreenerPage.module.css';
import { MARKET_CAP_TIERS, RISK_BOUNDS, YIELD_BOUNDS, type ScreenerCriteria } from '../../engine/screener';

interface ControlProps {
  criteria: ScreenerCriteria;
  onChange: (patch: Partial<ScreenerCriteria>) => void;
}

const percent = (value: number) => `${value}%`;
// The two ends of a range, labelled, so the track reads as a scale.
const ends = (bounds: { min: number; max: number }, format: (value: number) => string) => [
  { value: bounds.min, label: format(bounds.min) },
  { value: bounds.max, label: format(bounds.max) },
];
const YIELD_MARKS = ends(YIELD_BOUNDS, percent);
const RISK_MARKS = ends(RISK_BOUNDS, String);
const YIELD_STEP = 0.1;
const RISK_STEP = 1;

// The control behind each Screener filter pill. Each one edits a single
// criterion and nothing else; ScreenerFilterPill supplies the popover.
export function YieldControl({ criteria, onChange }: ControlProps) {
  return (
    <div className={styles.range}>
      <Slider
        label={`Yield · ${criteria.yieldMin.toFixed(1)}% – ${criteria.yieldMax.toFixed(1)}%`}
        min={YIELD_BOUNDS.min}
        max={YIELD_BOUNDS.max}
        step={YIELD_STEP}
        marks={YIELD_MARKS}
        value={[criteria.yieldMin, criteria.yieldMax]}
        onChange={([yieldMin, yieldMax]: [number, number]) => onChange({ yieldMin, yieldMax })}
        valueDisplay="none"
      />
    </div>
  );
}

export function RiskControl({ criteria, onChange }: ControlProps) {
  const reading = criteria.riskMax >= RISK_BOUNDS.max ? 'Any' : `≤ ${criteria.riskMax}`;
  return (
    <div className={styles.range}>
      <Slider
        label={`Risk score · ${reading}`}
        description="RiskLens, lower is safer"
        min={RISK_BOUNDS.min}
        max={RISK_BOUNDS.max}
        step={RISK_STEP}
        marks={RISK_MARKS}
        value={criteria.riskMax}
        onChange={(riskMax: number) => onChange({ riskMax })}
        valueDisplay="none"
      />
    </div>
  );
}

export function MarketCapControl({ criteria, onChange }: ControlProps) {
  return (
    <RadioList label="Market cap" isLabelHidden size="sm" value={String(criteria.marketCapMin)} onChange={(value) => onChange({ marketCapMin: Number(value) })}>
      {MARKET_CAP_TIERS.map((tier) => (
        <RadioListItem key={tier.value} value={String(tier.value)} label={tier.label} />
      ))}
    </RadioList>
  );
}

export function JurisdictionControl({ criteria, onChange, jurisdictions }: ControlProps & { jurisdictions: string[] }) {
  return (
    <div className={styles.bleedList}>
      <CheckboxList label="Jurisdiction" isLabelHidden density="compact" value={criteria.jurisdictions} onChange={(value) => onChange({ jurisdictions: value })}>
        {jurisdictions.map((jurisdiction) => (
          <CheckboxListItem key={jurisdiction} value={jurisdiction} label={jurisdiction} />
        ))}
      </CheckboxList>
    </div>
  );
}
