import type { ComponentType, SVGProps } from 'react';
import { BanknotesIcon, BuildingLibraryIcon, BuildingOffice2Icon, CurrencyDollarIcon, ShieldCheckIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import type { ScreenerAsset } from '../../engine/screener';
import { presetMatchCount, type PresetKind, type ScreenerPreset } from '../../engine/screenerPresets';
import { PageSection } from './PageSection';
import styles from './ScreenerPresets.module.css';
import quietTag from './QuietTag.module.css';

const ICON_SIZE = 20;
const KIND_ICON: Record<PresetKind, ComponentType<SVGProps<SVGSVGElement>>> = {
  income: BanknotesIcon,
  safety: ShieldCheckIcon,
  bonds: BuildingLibraryIcon,
  credit: CurrencyDollarIcon,
  'large-cap': BuildingOffice2Icon,
  crypto: SparklesIcon,
};

function matchLabel(count: number): string {
  return count === 1 ? '1 match' : `${count} matches`;
}

interface ScreenerPresetsProps {
  presets: ScreenerPreset[];
  /** The rows the presets would screen; null while they load, so no count is shown yet. */
  rows: ScreenerAsset[] | null;
  onApply: (preset: ScreenerPreset) => void;
}

// Screener starting points (2026-12-03, direct order, reference: a "Popular
// Screens" grid). A card sets the filter bar to that preset in one click;
// the pills then show what was applied and stay editable. Each card says how
// many rows it would return, and one that would return none is disabled,
// not hidden (honest controls). The section sits in a standard pane
// (2026-12-07, direct order); the cards inside stay borderless Astryx
// ClickableCards so they read as a list of options, not six nested panes.
export function ScreenerPresets({ presets, rows, onApply }: ScreenerPresetsProps) {
  return (
    <PageSection title="Popular screens">
      <div className={styles.grid}>
        {presets.map((preset) => {
          const count = rows === null ? null : presetMatchCount(rows, preset);
          const KindIcon = KIND_ICON[preset.kind];
          return (
            <ClickableCard key={preset.id} label={preset.title} variant="transparent" padding={2} isDisabled={count === 0} onClick={() => onApply(preset)} className={styles.card}>
              <div className={styles.row}>
                <span className={styles.tile} aria-hidden="true">
                  <KindIcon width={ICON_SIZE} height={ICON_SIZE} />
                </span>
                <div className={styles.text}>
                  <div className={styles.titleRow}>
                    <Text type="body" weight="medium">
                      {preset.title}
                    </Text>
                    {count !== null && (
                      <span className={quietTag.tag} title={matchLabel(count)}>
                        {count}
                      </span>
                    )}
                  </div>
                  <Text type="supporting" color="secondary" display="block">
                    {preset.description}
                  </Text>
                </div>
              </div>
            </ClickableCard>
          );
        })}
      </div>
    </PageSection>
  );
}
