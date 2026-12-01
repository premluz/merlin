import { useEffect, useRef } from 'react';
import { SPACING_BOUNDS, TITLE_GAP_BOUNDS, isDarkOnlyPreset, useUserThemeStore } from '../../engine/stores/userThemeStore';
import { useSettingsStore } from '../../engine/stores/settingsStore';

// Applies the user theme to <html>, same sanctioned channel as Frame's own
// data-theme write: attributes plus one numeric custom property. No colour is
// computed here — theme.user.css derives every token from --user-hue /
// --user-chroma, so a hue change recolours the whole app on the next style
// recalculation with no React re-render of any component.
export function useUserTheme(): void {
  const choice = useUserThemeStore((state) => state.choice);
  const scheme = useUserThemeStore((state) => state.scheme);
  const customHue = useUserThemeStore((state) => state.customHue);
  // The host's own inline color-scheme (Storybook's scheme toolbar writes
  // one), saved while a user theme is active and handed back on reset.
  const hostScheme = useRef<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const claimScheme = (value: 'dark' | 'light') => {
      if (hostScheme.current === null) hostScheme.current = root.style.colorScheme;
      root.style.colorScheme = value;
    };
    const releaseScheme = () => {
      if (hostScheme.current === null) return;
      root.style.colorScheme = hostScheme.current;
      hostScheme.current = null;
    };

    if (choice === null) {
      root.removeAttribute('data-user-theme');
      root.removeAttribute('data-user-preset');
      root.removeAttribute('data-user-scheme');
      root.style.removeProperty('--user-hue');
      // Original theme: its own light-dark() tokens follow color-scheme, so
      // an explicit Dark/Light is just a scheme claim; Auto hands it back.
      if (scheme === 'auto') releaseScheme();
      else claimScheme(scheme);
      return;
    }
    const resolved = isDarkOnlyPreset(choice) ? 'dark' : scheme === 'auto' ? resolveAutoScheme(hostScheme.current ?? root.style.colorScheme) : scheme;
    root.setAttribute('data-user-theme', '');
    root.setAttribute('data-user-preset', choice);
    root.setAttribute('data-user-scheme', resolved);
    // The user theme owns the scheme while active. An inline color-scheme
    // from the host outranks theme.user.css's own rule, and then every
    // light-dark() in the default theme resolves to the OTHER branch than the
    // user theme's tokens (2026-10-20: light user theme under Storybook's
    // "dark" toolbar left panelFlat cards transparent while sibling cards
    // stayed light — "listing page cards remain lighter").
    claimScheme(resolved);
    if (choice === 'custom') root.style.setProperty('--user-hue', String(customHue));
    else root.style.removeProperty('--user-hue');
  }, [choice, scheme, customHue]);
}

// The two spacing sliders. Separate from the colour effect above: they apply
// to the Original theme too, and a colour change must not touch them. A value
// at its default removes the override, so tokens.base.css stays the source.
export function useUserSpacing(): void {
  const cardPadding = useUserThemeStore((state) => state.cardPadding);
  const sectionGap = useUserThemeStore((state) => state.sectionGap);
  const titleGap = useUserThemeStore((state) => state.titleGap);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (name: string, px: number, fallback: number = SPACING_BOUNDS.default) => {
      if (px === fallback) root.style.removeProperty(name);
      else root.style.setProperty(name, `${px}px`);
    };
    apply('--card-padding', cardPadding);
    apply('--section-gap', sectionGap);
    apply('--card-title-gap', titleGap, TITLE_GAP_BOUNDS.default);
  }, [cardPadding, sectionGap, titleGap]);
}

// Auto for a derived theme: the host's explicit scheme if it set one
// (Storybook's toolbar), otherwise the OS preference.
function resolveAutoScheme(hostValue: string): 'dark' | 'light' {
  if (hostValue === 'dark' || hostValue === 'light') return hostValue;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

// A preset's hue is authored once, in theme.user.css; this reads it back so
// the custom slider starts where the chosen preset is.
export function readPresetHue(presetId: string): number {
  const probe = document.createElement('span');
  probe.setAttribute('data-user-preset', presetId);
  document.body.appendChild(probe);
  const hue = Number.parseFloat(getComputedStyle(probe).getPropertyValue('--user-hue'));
  probe.remove();
  return Number.isFinite(hue) ? hue : 250;
}

// Trend-chart colour mode (theme/chartColor.css). The default removes the
// attribute, so the stylesheet's :root values stay the source.
export function useChartColorMode(): void {
  const chartColor = useSettingsStore((state) => state.chartColor);
  useEffect(() => {
    const root = document.documentElement;
    if (chartColor === 'up-down') root.removeAttribute('data-chart-color');
    else root.setAttribute('data-chart-color', chartColor);
  }, [chartColor]);
}
