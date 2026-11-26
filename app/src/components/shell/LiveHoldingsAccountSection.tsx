import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { resolveClickedEntityId } from '../../engine/entityLinkClick';
import { DataTable } from '../nodes/DataTable';
import { buildHoldingsTable } from './liveHoldingsTable';
import { PageSection } from './PageSection';

const REMOVE_LABEL = 'Remove';

export interface LiveHoldingsAccountSectionProps {
  account: ImportedAccount;
  holdings: ValuedHolding[];
  onRemove: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

export function LiveHoldingsAccountSection({ account, holdings, onRemove, onOpenDetail }: LiveHoldingsAccountSectionProps) {
  const mismatched = holdings.filter((holding) => holding.currencyMismatch).length;
  return (
    <PageSection
      title={account.label}
      actions={<Button label={`${REMOVE_LABEL} ${account.label}`} variant="ghost" onClick={() => onRemove(account.id)} />}
    >
      {/* Delegated click: DataTable's entity cells carry data-entity-id (rule 7). */}
      <div
        onClick={(event) => {
          const entityId = resolveClickedEntityId(event);
          if (entityId) onOpenDetail(entityId);
        }}
      >
        <DataTable data={buildHoldingsTable(holdings)} />
      </div>
      {mismatched > 0 && (
        <Text type="supporting" color="secondary">
          {mismatched} position{mismatched === 1 ? '' : 's'} carry a cost in their own currency, shown with its code and not
          converted. Their market value counts toward the total; their gain is left out of it.
        </Text>
      )}
    </PageSection>
  );
}
