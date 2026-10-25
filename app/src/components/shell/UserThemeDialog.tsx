import { useMemo } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Slider } from '@astryxdesign/core/Slider';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import {
  USER_THEME_PRESETS,
  useUserThemeStore,
  type UserThemePresetId,
  type UserThemeScheme,
} from '../../engine/stores/userThemeStore';
import { readPresetHue } from './useUserTheme';
import styles from './UserThemeDialog.module.css';

const ORIGINAL = 'original';
const HUE_MAX = 360;

function isPresetId(value: string): value is UserThemePresetId {
  return USER_THEME_PRESETS.some((preset) => preset.id === value);
}

function isScheme(value: string): value is UserThemeScheme {
  return value === 'auto' || value === 'dark' || value === 'light';
}

interface UserThemeDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

// Analyst menu → Theme (2026-10-20). Pick a preset or drag the hue; every
// token in the app is re-derived from that one hue by theme.user.css — this
// dialog only writes the choice into userThemeStore. Session-scoped.
export function UserThemeDialog({ isOpen, onOpenChange }: UserThemeDialogProps) {
  const choice = useUserThemeStore((state) => state.choice);
  const scheme = useUserThemeStore((state) => state.scheme);
  const customHue = useUserThemeStore((state) => state.customHue);
  const selectPreset = useUserThemeStore((state) => state.selectPreset);
  const setCustomHue = useUserThemeStore((state) => state.setCustomHue);
  const setScheme = useUserThemeStore((state) => state.setScheme);
  const reset = useUserThemeStore((state) => state.reset);

  // Only read while the dialog is open — the preset's own hue, authored once
  // in theme.user.css, so the slider starts where the chosen preset is.
  const presetHue = useMemo(
    () => (isOpen && choice !== null && choice !== 'custom' ? readPresetHue(choice) : customHue),
    [isOpen, choice, customHue],
  );
  const sliderHue = choice === 'custom' ? customHue : presetHue;

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={460}>
      <DialogHeader title="Theme" subtitle="Pick a colour — every token is derived from it live" onOpenChange={onOpenChange} />
      <div className={styles.body}>
        <div className={styles.section}>
          <Text type="label">Preset</Text>
          <div className={styles.presets}>
            <ToggleButtonGroup
              label="Theme preset"
              type="single"
              value={choice === null ? ORIGINAL : choice}
              onChange={(value) => {
                // Radio-like: clicking the selected option again makes the
                // group emit null — ignore it, or re-clicking a preset would
                // silently fall back to Original.
                if (value === null) return;
                if (value === ORIGINAL) reset();
                else if (isPresetId(value)) selectPreset(value);
              }}
            >
              <ToggleButton value={ORIGINAL} label="Original theme">
                Original
              </ToggleButton>
              {USER_THEME_PRESETS.map((preset) => (
                <ToggleButton
                  key={preset.id}
                  value={preset.id}
                  label={preset.label}
                  icon={<span className={styles.swatch} data-user-preset={preset.id} />}
                >
                  {preset.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        </div>
        <div className={styles.section}>
          <Slider
            label="Hue"
            min={0}
            max={HUE_MAX}
            step={1}
            value={sliderHue}
            onChange={setCustomHue}
            valueDisplay="text"
            description="Drag to pick any hue — chroma and lightness stay on the measured ladders."
          />
        </div>
        <div className={styles.section}>
          <Text type="label">Scheme</Text>
          <SegmentedControl
            label="Colour scheme"
            value={scheme}
            onChange={(value) => {
              if (isScheme(value)) setScheme(value);
            }}
          >
            <SegmentedControlItem value="auto" label="Auto" />
            <SegmentedControlItem value="dark" label="Dark" />
            <SegmentedControlItem value="light" label="Light" />
          </SegmentedControl>
          <Text type="supporting" color="secondary">
            Auto follows your system. Applies to Original and every preset. Session only — resets on reload.
          </Text>
        </div>
        <div className={styles.footer}>
          <Button label="Done" variant="primary" onClick={() => onOpenChange(false)} />
        </div>
      </div>
    </Dialog>
  );
}
