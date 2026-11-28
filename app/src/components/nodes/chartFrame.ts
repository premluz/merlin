// One frame for every axis chart, so a chart fills its pane on the pane's
// own padding (2026-11-28 review: charts sat off-centre, pushed right by a
// fixed 60px axis gutter that the labels never filled).

// Nothing on the sides: the Y labels start on the pane's left padding, the
// plot ends on its right padding. Top keeps the highest tick label whole.
export const CHART_MARGIN = { top: 8, right: 0, bottom: 0, left: 0 };

// recharts measures the rendered tick labels and reserves exactly that
// (label + tick line + gap), so a tick must sit at dx 0 to stay inside it.
export const Y_AXIS_WIDTH = 'auto';

// recharts finds the labels to measure by the class it hands each tick.
// Only side-anchored (Y) ticks keep it: on a centred (X) tick the same class
// makes recharts size the label without tabular numerals, too narrow, and
// the last date on a line chart is then placed 3px past the SVG edge.
export const measuredTickClass = (textAnchor: 'start' | 'middle' | 'end', className: string | undefined) =>
  textAnchor === 'middle' ? undefined : className;
