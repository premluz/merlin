import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';

interface StaleDataBannerProps {
  asOf: string;
  onRetry: () => void;
}

const RETRY_LABEL = 'Retry';

// asOf is an ISO timestamp from the gateway; an unparseable value is shown
// verbatim rather than hidden, so a bad upstream stamp stays visible.
function formatAsOf(asOf: string): string {
  const parsed = new Date(asOf);
  return Number.isNaN(parsed.getTime()) ? asOf : parsed.toLocaleString();
}

export function StaleDataBanner({ asOf, onRetry }: StaleDataBannerProps) {
  return (
    <Banner
      status="warning"
      title="Showing cached data"
      description={`Last updated ${formatAsOf(asOf)}. The source could not be reached.`}
      endContent={<Button label={RETRY_LABEL} variant="ghost" onClick={onRetry} />}
    />
  );
}
