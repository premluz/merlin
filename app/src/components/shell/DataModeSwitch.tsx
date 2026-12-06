import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { DataModeSchema, useDataModeStore } from '../../engine/stores/dataModeStore';
import hug from './SegmentedHug.module.css';

// Title-bar switch beside Artifacts (2026-12-05, direct order): replaces the
// "Live data" badge, so the mode is both shown and changed in one place.
// Settings → Data keeps the same control with its explanation.
export function DataModeSwitch() {
  const dataMode = useDataModeStore((state) => state.dataMode);
  const setDataMode = useDataModeStore((state) => state.setDataMode);
  return (
    <SegmentedControl label="Data mode" size="sm" className={hug.hug} value={dataMode} onChange={(value) => setDataMode(DataModeSchema.parse(value))}>
      <SegmentedControlItem value="live" label="Live data" />
      <SegmentedControlItem value="demo" label="Demo data" />
    </SegmentedControl>
  );
}
