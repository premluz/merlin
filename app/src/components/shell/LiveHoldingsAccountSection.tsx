import { useState } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { resolveClickedEntityId } from '../../engine/entityLinkClick';
import { DataTable } from '../nodes/DataTable';
import { buildHoldingsTable } from './liveHoldingsTable';
import { PageSection } from './PageSection';

const REMOVE_LABEL = 'Remove';
const CONFIRM_WIDTH = 400;

export interface LiveHoldingsAccountSectionProps {
  account: ImportedAccount;
  holdings: ValuedHolding[];
  onRemove: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

export function LiveHoldingsAccountSection({ account, holdings, onRemove, onOpenDetail }: LiveHoldingsAccountSectionProps) {
  const mismatched = holdings.filter((holding) => holding.currencyMismatch).length;
  const [isConfirming, setIsConfirming] = useState(false);
  // Visible text stays short in the header; the label names the account for
  // screen readers, since every section has a Remove button.
  const removeButton = (
    <Button label={`${REMOVE_LABEL} ${account.label}`} variant="ghost" onClick={() => setIsConfirming(true)}>
      {REMOVE_LABEL}
    </Button>
  );
  return (
    <PageSection title={account.label} actions={removeButton}>
      {/* Delegated click: DataTable's entity cells carry data-entity-id (rule 7). */}
      <div
        onClick={(event) => {
          const entityId = resolveClickedEntityId(event);
          if (entityId) onOpenDetail(entityId);
        }}
      >
        <DataTable data={buildHoldingsTable(holdings)} hasCount={false} />
      </div>
      {mismatched > 0 && (
        <Text type="supporting" color="secondary">
          {mismatched} position{mismatched === 1 ? '' : 's'} carry a cost in their own currency, shown with its code and not
          converted. Their market value counts toward the total; their gain is left out of it.
        </Text>
      )}
      {/* Imports live for the session only, so a removed account can only come back by importing the file again. */}
      <AlertDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Remove ${account.label}?`}
        description="Its positions leave this page. To see them again, import the file again."
        actionLabel={REMOVE_LABEL}
        actionVariant="destructive"
        onAction={() => onRemove(account.id)}
        width={CONFIRM_WIDTH}
      />
    </PageSection>
  );
}
