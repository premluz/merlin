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
import { Frame } from './components/shell/Frame';
import { isTheme, type Theme } from './components/ThemeSwitch/ThemeSwitch';
import { loadSamplePortfolio } from './engine/portfolio/samplePortfolio';

// Live Portfolio opens on the sample accounts instead of an empty page, so a
// visitor clicking around sees the product filled in. They are marked as the
// sample, can be removed on the page or in Settings, and last for the session.
loadSamplePortfolio();

// App entry (Phase 10): the same CSS stack as .storybook/preview.ts, then
// the shell. `?theme=<name>` picks the starting theme so one deployed URL
// can be embedded per-theme; anything unrecognised falls back to default.
function initialTheme(): Theme {
  const requested = new URLSearchParams(window.location.search).get('theme');
  return requested !== null && isTheme(requested) ? requested : 'default';
}

const container = document.getElementById('root');
if (container === null) {
  throw new Error('main.tsx: #root element missing from index.html');
}

createRoot(container).render(<Frame initialTheme={initialTheme()} />);
