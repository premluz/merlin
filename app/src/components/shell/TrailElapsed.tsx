import { useEffect, useState } from 'react';
import { Text } from '@astryxdesign/core/Text';

// Coarse enough to stay cheap, fine enough that a one-decimal seconds label
// visibly counts.
const TICK_MS = 100;

interface TrailElapsedProps {
  /** Wall-clock start of the trail now playing; null for a settled turn. */
  startedAt: number | null;
  isComplete: boolean;
  /** The trail player's own figure: updated per step, final once complete. */
  reportedMs: number;
}

function format(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

// The transcript header's seconds, counted up live while a trail plays
// (2026-11-29, direct feedback: it stayed at 0 and only showed the total
// afterwards — the player reports elapsed time only when a step changes).
// Its own component so the 100ms tick re-renders this label alone, not the
// whole transcript.
export function TrailElapsed({ startedAt, isComplete, reportedMs }: TrailElapsedProps) {
  const [now, setNow] = useState(() => Date.now());
  const isTicking = startedAt !== null && !isComplete;
  useEffect(() => {
    if (!isTicking) return;
    const handle = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(handle);
  }, [isTicking]);
  const ms = isTicking ? Math.max(reportedMs, now - startedAt) : reportedMs;
  return (
    <Text type="supporting" color="disabled" hasTabularNumbers>
      {format(ms)}
    </Text>
  );
}
