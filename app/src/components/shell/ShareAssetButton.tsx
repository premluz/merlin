import { useEffect, useState } from 'react';
import { ArrowUpOnSquareIcon } from '@heroicons/react/24/outline';
import { IconButton } from '@astryxdesign/core/IconButton';

const COPIED_MS = 1600;

// Share (2026-11-07, direct order): the platform share sheet where one
// exists, otherwise the asset and the page address on the clipboard. The
// tooltip confirms the copy, since nothing else on screen changes. The address
// opens this asset (pageStore hash-encodes the entity id); the text names it
// too, so the message reads on its own.
export function ShareAssetButton({ name, symbol }: { name: string; symbol: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function share() {
    const text = `${name} (${symbol})`;
    if (navigator.share) {
      try {
        await navigator.share({ title: text, url: window.location.href });
      } catch (error) {
        // Dismissing the sheet rejects with AbortError — not a failure.
        if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
      }
      return;
    }
    await navigator.clipboard.writeText(`${text} — ${window.location.href}`);
    setCopied(true);
  }

  return (
    <IconButton
      label={`Share ${name}`}
      tooltip={copied ? 'Copied to clipboard' : 'Share'}
      icon={<ArrowUpOnSquareIcon width={16} height={16} />}
      variant="ghost"
      size="sm"
      onClick={() => void share()}
    />
  );
}
