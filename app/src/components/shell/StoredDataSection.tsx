import { useState } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { clearStoredData } from '../../engine/clearStoredData';
import { useImportedHoldingsStore } from '../../engine/stores/importedHoldingsStore';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { PageSection } from './PageSection';

const CLEAR_LABEL = 'Clear stored data';
const CONFIRM_WIDTH = 420;

function summary(turnCount: number, accountCount: number): string {
  if (turnCount === 0 && accountCount === 0) return 'Nothing is stored in this browser.';
  const turns = turnCount === 1 ? '1 question and its answer' : `${turnCount} questions with their answers`;
  const accounts = `${accountCount} portfolio ${accountCount === 1 ? 'account' : 'accounts'}`;
  return `This browser keeps ${turns}, and ${accounts}. Nothing here is sent anywhere.`;
}

// Persisted personal data (2026-12-01): conversations and imported holdings
// survive a reload, so the visitor gets one place to forget them. The button
// is disabled, not hidden, when there is nothing to clear (honest controls).
export function StoredDataSection() {
  const turnCount = useSessionStore((state) => state.turns.length);
  const accountCount = useImportedHoldingsStore((state) => state.accounts.length);
  const [isConfirming, setIsConfirming] = useState(false);
  const toast = useToast();
  const isEmpty = turnCount === 0 && accountCount === 0;

  return (
    <PageSection title="Stored data" source="Saved on this device">
      <Text type="supporting">{summary(turnCount, accountCount)}</Text>
      <div>
        <Button label={CLEAR_LABEL} variant="secondary" isDisabled={isEmpty} onClick={() => setIsConfirming(true)} />
      </div>
      <AlertDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title="Clear stored data?"
        description="Your conversations, their artifacts and your imported portfolio accounts are removed from this browser. Settings and your watchlist stay. This cannot be undone."
        actionLabel={CLEAR_LABEL}
        actionVariant="destructive"
        onAction={() => {
          clearStoredData();
          setIsConfirming(false);
          toast({ body: 'Stored data cleared.', uniqueID: 'stored-data-cleared' });
        }}
        width={CONFIRM_WIDTH}
      />
    </PageSection>
  );
}
