import type { ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Popover } from '@astryxdesign/core/Popover';
import { Text } from '@astryxdesign/core/Text';
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';
import styles from './ScreenerPage.module.css';

interface ScreenerFilterPillProps {
  label: string;
  /** The filter's current value, or null when it is off. */
  value: string | null;
  /** Non-null: the source has no such field, so the pill is disabled and says why. */
  unsourcedNote: string | null;
  /** What the filter can and cannot match, shown under its control. */
  note: string | null;
  onClear: () => void;
  /** Popover width: a short option list wants less room than a range. */
  width: ScreenerFilterWidth;
  /** The control that edits the filter. */
  children: ReactNode;
}

export type ScreenerFilterWidth = 'list' | 'range';

const OFF_VALUE = 'Any';
const POPOVER_WIDTH: Record<ScreenerFilterWidth, number> = { list: 232, range: 288 };
const ICON_SIZE = 14;

function PillText({ label, value, isSet }: { label: string; value: string; isSet: boolean }) {
  return (
    <span className={styles.pillText}>
      <Text type="label" color="secondary">
        {label}:
      </Text>
      <Text type="label" weight={isSet ? 'semibold' : 'normal'} hasTabularNumbers>
        {value}
      </Text>
    </span>
  );
}

// One filter as a "Label: Value" pill that opens its control in a popover.
// The pill itself reports the filter's state, so a screen of filters costs
// one row and the reader still sees what is set without opening anything.
export function ScreenerFilterPill({ label, value, unsourcedNote, note, onClear, width, children }: ScreenerFilterPillProps) {
  if (unsourcedNote !== null) {
    return (
      <Button label={`${label}: ${unsourcedNote}`} variant="secondary" size="sm" isDisabled>
        <PillText label={label} value={unsourcedNote} isSet={false} />
      </Button>
    );
  }
  const isSet = value !== null;
  const shown = value ?? OFF_VALUE;
  return (
    <div className={styles.pill}>
      <Popover
        label={`${label} filter`}
        placement="below"
        alignment="start"
        width={POPOVER_WIDTH[width]}
        content={
          <div className={styles.popover}>
            {children}
            {note !== null && (
              <div className={styles.popoverNote}>
                <Text type="supporting" color="secondary" display="block">
                  {note}
                </Text>
              </div>
            )}
          </div>
        }
      >
        {(trigger) => (
          <Button {...trigger} label={`${label}: ${shown}`} variant="secondary" size="sm" endContent={<ChevronDownIcon width={ICON_SIZE} height={ICON_SIZE} />}>
            <PillText label={label} value={shown} isSet={isSet} />
          </Button>
        )}
      </Popover>
      {isSet && <Button label={`Clear ${label} filter`} variant="ghost" size="sm" isIconOnly icon={<XMarkIcon width={ICON_SIZE} height={ICON_SIZE} />} onClick={onClear} />}
    </div>
  );
}
