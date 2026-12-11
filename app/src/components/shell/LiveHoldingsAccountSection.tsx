import { useState } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { resolveClickedEntityId } from '../../engine/entityLinkClick';
import { DataTable } from '../nodes/DataTable';
import { buildHoldingsTable } from '../../engine/portfolio/liveHoldingsTable';
import { PageSection } from './PageSection';

const REMOVE_LABEL = 'Remove';
const CONFIRM_WIDTH = 400;

export interface LiveHoldingsAccountSectionProps {
  account: ImportedAccount;
  holdings: readonly ValuedHolding[];
  /** Priced positions of every account shown: what a row's weight is a share of. */
  positionsTotal: number;
  /** The fraction a full weight bar stands for, shared by every account's table. */
  weightScale: number;
  /** The account's cash, when its ledger gives one. */
  cash: number | null;
  /** Omitted where the account cannot be removed (demo mode's built-in sample). */
  onRemove?: (id: string) => void;
  /** Omitted where assets have no detail page; their cells then render as plain text. */
  onOpenDetail?: (id: string) => void;
}

function mismatchNote(count: number): string {
  if (count === 1) {
    return '1 position carries a cost in its own currency, shown with its code and not converted. Its market value counts toward the total; its gain is left out of it.';
  }
  return `${count} positions carry a cost in their own currency, shown with its code and not converted. Their market value counts toward the total; their gain is left out of it.`;
}

function convertedNote(count: number): string {
  const subject = count === 1 ? '1 position\u2019s cost was' : `${count} positions\u2019 costs were`;
  return `${subject} converted to dollars at the latest ECB reference rate, so the gain shown includes currency movement since purchase.`;
}

export function LiveHoldingsAccountSection({ account, holdings, positionsTotal, weightScale, cash, onRemove, onOpenDetail }: LiveHoldingsAccountSectionProps) {
  const mismatched = holdings.filter((holding) => holding.currencyMismatch).length;
  const converted = holdings.filter((holding) => holding.convertedFrom !== undefined).length;
  const [isConfirming, setIsConfirming] = useState(false);
  // Visible text stays short in the header; the label names the account for
  // screen readers, since every section has a Remove button.
  const removeButton = onRemove === undefined ? null : (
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
          if (entityId && onOpenDetail !== undefined) onOpenDetail(entityId);
        }}
      >
        <DataTable data={buildHoldingsTable(holdings, { linkAssets: onOpenDetail !== undefined, positionsTotal, weightScale, cash })} hasCount={false} />
      </div>
      {mismatched > 0 && (
        <Text type="supporting" color="secondary">
          {mismatchNote(mismatched)}
        </Text>
      )}
      {converted > 0 && (
        <Text type="supporting" color="secondary">
          {convertedNote(converted)}
        </Text>
      )}
      {/* A removed account is gone from this browser's storage too, so it can only come back by importing the file again. */}
      {onRemove !== undefined && (
        <AlertDialog
          isOpen={isConfirming}
          onOpenChange={setIsConfirming}
          title={`Remove ${account.label}?`}
          description={account.isSample === true ? 'The sample positions leave this page. You can load the sample again at any time.' : 'Its positions leave this page. To see them again, import the file again.'}
          actionLabel={REMOVE_LABEL}
          actionVariant="destructive"
          onAction={() => onRemove(account.id)}
          width={CONFIRM_WIDTH}
        />
      )}
    </PageSection>
  );
}
