import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';

const RETRY_LABEL = 'Retry';

export interface SectionNoticeBannerProps {
  title: string;
  message: string;
  retryable: boolean;
  onRetry: () => void;
}

// Shared by every live section that can degrade independently of its page.
export function SectionNoticeBanner({ title, message, retryable, onRetry }: SectionNoticeBannerProps) {
  return (
    <Banner
      status="warning"
      title={title}
      description={message}
      {...(retryable ? { endContent: <Button label={RETRY_LABEL} variant="ghost" onClick={onRetry} /> } : {})}
    />
  );
}
