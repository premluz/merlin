import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import './theme/tokens.base.css';
import './theme/theme.default.css';
import './theme/theme.ops-dark.css';
import './theme/theme.glass.css';
import './theme/theme.glass-light.css';
import './theme/theme.safe-one.css';
import './theme/theme.user.css';
import './theme/chartColor.css';
import './theme/homeBackdrop.css';
import './theme/tooltipMaterial.css';
import './theme/astryx-list.css';
import './theme/astryx-rows.css';
import { Frame } from './components/shell/Frame';
import { ErrorBoundary } from './components/shell/ErrorBoundary';
import { RenderErrorState } from './components/shell/RenderErrorState';
import { isTheme, type Theme } from './components/ThemeSwitch/ThemeSwitch';
import { loadSamplePortfolioOnFirstVisit } from './engine/portfolio/samplePortfolio';
import { useUserThemeStore } from './engine/stores/userThemeStore';
import { installStaleChunkReload } from './engine/reloadOnStaleChunk';

// Live Portfolio opens on the sample accounts instead of an empty page, so a
// visitor clicking around sees the product filled in. They are marked as the
// sample, can be removed on the page or in Settings, and a removal sticks:
// only a first visit (nothing stored) loads them.
loadSamplePortfolioOnFirstVisit();
installStaleChunkReload();

// App entry (Phase 10): the same CSS stack as .storybook/preview.ts, then
// the shell. `?theme=<name>` picks the starting theme so one deployed URL
// can be embedded per-theme; anything unrecognised falls back to default.
function initialTheme(): Theme {
  const requested = new URLSearchParams(window.location.search).get('theme');
  return requested !== null && isTheme(requested) ? requested : 'default';
}

// `?scheme=dark|light` starts in that scheme instead of following the OS, so an
// embed (the portfolio's prototype view) can open dark whatever the visitor's
// OS prefers. Session-only like the menu's own choice; anything else is Auto.
function applyRequestedScheme(): void {
  const requested = new URLSearchParams(window.location.search).get('scheme');
  if (requested === 'dark' || requested === 'light') useUserThemeStore.getState().setScheme(requested);
}
applyRequestedScheme();

const container = document.getElementById('root');
if (container === null) {
  throw new Error('main.tsx: #root element missing from index.html');
}

// Last line of defence: if the shell itself throws, show a reload card
// instead of a blank page. Pages have their own boundary (PageOutlet.tsx).
createRoot(container).render(
  <ErrorBoundary
    label="app"
    fallback={(error) => <RenderErrorState scope="app" error={error} onRetry={() => window.location.reload()} />}
  >
    <Frame initialTheme={initialTheme()} />
  </ErrorBoundary>,
);
