import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { isPageWidth, useSettingsStore } from '../../engine/stores/settingsStore';
import styles from './UserThemeDialog.module.css';
import hug from './SegmentedHug.module.css';

// Settings → Appearance → Page width (2026-12-07, direct order). PageShell
// reads the choice; this only sets it. Same control pattern as ThemeControls'
// trend-chart colour.
export function PageWidthControl() {
  const pageWidth = useSettingsStore((state) => state.pageWidth);
  const setPageWidth = useSettingsStore((state) => state.setPageWidth);

  return (
    <div className={styles.section}>
      <Text type="label">Layout</Text>
      <SegmentedControl
        label="Page width"
        className={hug.hug}
        value={pageWidth}
        onChange={(value) => {
          if (isPageWidth(value)) setPageWidth(value);
        }}
      >
        <SegmentedControlItem value="reading" label="Reading" />
        <SegmentedControlItem value="wide" label="Wide" />
        <SegmentedControlItem value="full" label="Full" />
      </SegmentedControl>
      <Text type="supporting" color="secondary">
        Reading is the narrower width Market Pulse used to have (about 1300px), Wide is 1600px; both centre the page. Full fills the window.
      </Text>
    </div>
  );
}
