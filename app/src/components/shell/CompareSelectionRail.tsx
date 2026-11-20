import { useState } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Kbd } from '@astryxdesign/core/Kbd';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Text } from '@astryxdesign/core/Text';
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import {
  MAX_COMPARE_SERIES,
  buildSeriesKey,
  type CompareInput,
  type CompareMetric,
  type CompareSlot,
} from '../../engine/stores/compareStore';
import type { CompareCandidate, ResolvedCompareSeries } from '../../engine/compareData';
import styles from './ComparePage.module.css';

const SLOT_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.slot0,
  1: styles.slot1,
  2: styles.slot2,
  3: styles.slot3,
  4: styles.slot4,
  5: styles.slot5,
};

export interface CompareSuggestion {
  entityId: string;
  symbol: string;
  name: string;
  metric: CompareMetric;
  metricLabel: string;
}

export interface CompareSelectionRailProps {
  seriesList: readonly ResolvedCompareSeries[];
  candidates: readonly CompareCandidate[];
  suggestions: readonly CompareSuggestion[];
  isPickerOpen: boolean;
  onTogglePicker: () => void;
  onAddSeries: (input: CompareInput) => void;
  onRemoveSeries: (key: string) => void;
  onOpenEntity: (entityId: string) => void;
}

function PickerDropdown({
  candidates,
  activeKeys,
  isFull,
  onSelect,
}: {
  candidates: readonly CompareCandidate[];
  activeKeys: ReadonlySet<string>;
  isFull: boolean;
  onSelect: (input: CompareInput) => void;
}) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();
  const filtered = candidates.filter(
    (item) =>
      normalized === '' ||
      item.name.toLowerCase().includes(normalized) ||
      item.symbol.toLowerCase().includes(normalized),
  );

  return (
    <div className={styles.pickerDropdown} data-testid="compare-picker-dropdown">
      <TextInput label="Search graphs to compare" isLabelHidden placeholder="Search ticker or asset…" value={query} onChange={setQuery} size="sm" />
      {filtered.map((candidate) => {
        const primaryKey = buildSeriesKey(candidate.entityId, 'primary');
        return (
          <button
            key={primaryKey}
            type="button"
            className={styles.pickerOption}
            disabled={isFull || activeKeys.has(primaryKey)}
            onClick={() => onSelect({ entityId: candidate.entityId, metric: 'primary' })}
          >
            <span>
              <Text type="supporting" weight="semibold">{candidate.symbol}</Text>{' '}
              <Text type="supporting" color="secondary">{candidate.metricLabel}</Text>
            </span>
            <PlusIcon width={14} height={14} />
          </button>
        );
      })}
    </div>
  );
}

export function CompareSelectionRail({
  seriesList,
  candidates,
  suggestions,
  isPickerOpen,
  onTogglePicker,
  onAddSeries,
  onRemoveSeries,
  onOpenEntity,
}: CompareSelectionRailProps) {
  const isFull = seriesList.length >= MAX_COMPARE_SERIES;
  const activeKeys = new Set(seriesList.map((item) => item.ref.key));

  return (
    <div className={styles.selectionRail}>
      <div className={styles.railHeader}>
        <Text type="body" weight="semibold">Graph selection</Text>
        <Text type="supporting" color="secondary" hasTabularNumbers>{`${seriesList.length}/${MAX_COMPARE_SERIES}`}</Text>
      </div>

      <button type="button" className={styles.pickerTrigger} onClick={onTogglePicker} data-testid="compare-picker-trigger">
        <span>+ Compare graphs</span>
        <Kbd keys="c" />
      </button>

      {isPickerOpen && (
        <PickerDropdown
          candidates={candidates}
          activeKeys={activeKeys}
          isFull={isFull}
          onSelect={(input) => {
            onAddSeries(input);
            onTogglePicker();
          }}
        />
      )}

      <div className={styles.pillList} data-testid="compare-active-pills">
        {seriesList.map((item) => (
          <div key={item.ref.key} className={`${styles.seriesPill ?? ''} ${SLOT_CLASS[item.ref.colorSlot] ?? ''}`}>
            <button type="button" className={styles.pillIdentity} onClick={() => onOpenEntity(item.entityId)}>
              <Text type="supporting" weight="semibold">{item.symbol}</Text>
              <Text type="supporting" color="secondary" maxLines={1}>{item.metricLabel}</Text>
            </button>
            <IconButton
              label={`Remove ${item.symbol} ${item.metricLabel}`}
              tooltip="Remove from comparison"
              icon={<XMarkIcon width={14} height={14} />}
              variant="ghost"
              size="sm"
              onClick={() => onRemoveSeries(item.ref.key)}
            />
          </div>
        ))}
      </div>

      {suggestions.length > 0 && (
        <div className={styles.pillList}>
          <Text type="supporting" weight="semibold" color="secondary">Comparison suggestions</Text>
          {suggestions.map((suggestion) => (
            <button
              key={buildSeriesKey(suggestion.entityId, suggestion.metric)}
              type="button"
              className={styles.suggestionPill}
              disabled={isFull}
              onClick={() => onAddSeries({ entityId: suggestion.entityId, metric: suggestion.metric })}
            >
              {/* The name, not the symbol: demo symbols are derived initials
                  ("AE", "VM"), which nobody can read as an asset. */}
              <span className={styles.suggestionText}>
                <Text type="supporting" weight="semibold">{suggestion.name}</Text>{' '}
                <Text type="supporting" color="secondary">{suggestion.metricLabel}</Text>
              </span>
              <PlusIcon width={14} height={14} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
