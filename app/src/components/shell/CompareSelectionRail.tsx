import { useMemo, type RefObject } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { Typeahead, createStaticSource, type SearchableItem } from '@astryxdesign/core/Typeahead';
import { EyeIcon, EyeSlashIcon, MagnifyingGlassIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import {
  MAX_COMPARE_SERIES,
  buildSeriesKey,
  type CompareInput,
  type CompareSlot,
} from '../../engine/stores/compareStore';
import type { CompareCandidate, CompareSuggestionGroup, ResolvedCompareSeries } from '../../engine/compareData';
import styles from './ComparePage.module.css';

const SLOT_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.slot0,
  1: styles.slot1,
  2: styles.slot2,
  3: styles.slot3,
  4: styles.slot4,
  5: styles.slot5,
};

export interface CompareSelectionRailProps {
  seriesList: readonly ResolvedCompareSeries[];
  hiddenKeys: readonly string[];
  candidates: readonly CompareCandidate[];
  suggestionGroups: readonly CompareSuggestionGroup[];
  pickerRef: RefObject<HTMLDivElement | null>;
  onAddSeries: (input: CompareInput) => void;
  onRemoveSeries: (key: string) => void;
  onToggleHidden: (key: string) => void;
  onOpenEntity: (entityId: string) => void;
}

interface PickerItem extends SearchableItem<CompareInput> {
  auxiliaryData: CompareInput;
}

function ComparePicker({
  candidates,
  activeKeys,
  isFull,
  pickerRef,
  onSelect,
}: {
  candidates: readonly CompareCandidate[];
  activeKeys: ReadonlySet<string>;
  isFull: boolean;
  pickerRef: RefObject<HTMLDivElement | null>;
  onSelect: (input: CompareInput) => void;
}) {
  const source = useMemo(() => {
    const items: PickerItem[] = candidates
      .filter((candidate) => !activeKeys.has(buildSeriesKey(candidate.entityId, 'primary')))
      .map((candidate) => ({
        id: buildSeriesKey(candidate.entityId, 'primary'),
        label: `${candidate.symbol} ${candidate.metricLabel}`,
        auxiliaryData: { entityId: candidate.entityId, metric: 'primary' },
        element: (
          <span>
            <Text type="supporting" weight="semibold">{candidate.symbol}</Text>{' '}
            <Text type="supporting" color="secondary">{candidate.name} · {candidate.metricLabel}</Text>
          </span>
        ),
      }));
    const names = new Map(candidates.map((candidate) => [buildSeriesKey(candidate.entityId, 'primary'), candidate.name]));
    return createStaticSource(items, { keywords: (item) => [names.get(item.id) ?? ''] });
  }, [candidates, activeKeys]);

  return (
    <Typeahead<PickerItem>
      ref={pickerRef}
      label="Compare graphs"
      isLabelHidden
      placeholder="Search ticker or asset…"
      startIcon={MagnifyingGlassIcon}
      size="sm"
      searchSource={source}
      value={null}
      onChange={(item) => {
        if (item) onSelect(item.auxiliaryData);
      }}
      hasEntriesOnFocus
      debounceMs={0}
      isDisabled={isFull}
      disabledMessage={`The chart holds ${MAX_COMPARE_SERIES} graphs. Remove one to add another.`}
      data-testid="compare-picker"
    />
  );
}

export function CompareSelectionRail({
  seriesList,
  hiddenKeys,
  candidates,
  suggestionGroups,
  pickerRef,
  onAddSeries,
  onRemoveSeries,
  onToggleHidden,
  onOpenEntity,
}: CompareSelectionRailProps) {
  const isFull = seriesList.length >= MAX_COMPARE_SERIES;
  const activeKeys = new Set(seriesList.map((item) => item.ref.key));
  const hiddenSet = new Set(hiddenKeys);

  return (
    <div className={styles.selectionRail}>
      <div className={styles.railHeader}>
        <Text type="label">Graph selection</Text>
        <Badge variant="neutral" label={`${seriesList.length}/${MAX_COMPARE_SERIES}`} />
      </div>

      <ComparePicker candidates={candidates} activeKeys={activeKeys} isFull={isFull} pickerRef={pickerRef} onSelect={onAddSeries} />

      <div className={styles.pillList} data-testid="compare-active-pills">
        {seriesList.map((item) => {
          const isHidden = hiddenSet.has(item.ref.key);
          return (
            <div
              key={item.ref.key}
              className={`${styles.seriesPill ?? ''} ${SLOT_CLASS[item.ref.colorSlot] ?? ''} ${isHidden ? (styles.seriesPillHidden ?? '') : ''}`}
            >
              <button type="button" className={styles.pillIdentity} onClick={() => onOpenEntity(item.entityId)}>
                <span className={styles.seriesDot} aria-hidden="true" />
                <Text type="supporting" weight="semibold">{item.symbol}</Text>
                <Text type="supporting" color="secondary" maxLines={1}>{item.metricLabel}</Text>
              </button>
              <span className={styles.pillActions}>
                <IconButton
                  label={isHidden ? `Show ${item.symbol}` : `Hide ${item.symbol}`}
                  tooltip={isHidden ? `Show ${item.symbol} on chart` : `Hide ${item.symbol} from chart`}
                  icon={isHidden ? <EyeSlashIcon width={14} height={14} /> : <EyeIcon width={14} height={14} />}
                  variant="ghost"
                  size="sm"
                  className={isHidden ? undefined : styles.revealOnHover}
                  onClick={() => onToggleHidden(item.ref.key)}
                />
                <IconButton
                  label={`Remove ${item.symbol} ${item.metricLabel}`}
                  tooltip="Remove from comparison"
                  icon={<XMarkIcon width={14} height={14} />}
                  variant="ghost"
                  size="sm"
                  className={styles.revealOnHover}
                  onClick={() => onRemoveSeries(item.ref.key)}
                />
              </span>
            </div>
          );
        })}
      </div>

      {suggestionGroups.length > 0 && (
        <div className={styles.pillList}>
          <Text type="supporting" weight="semibold" color="secondary">Comparison suggestions</Text>
          {suggestionGroups.map((group) => (
            <div key={group.kind} className={styles.suggestionGroup}>
              <Text type="supporting" color="secondary" className={styles.groupLabel}>{group.label}</Text>
              {group.items.map((suggestion) => (
                <button
                  key={buildSeriesKey(suggestion.entityId, suggestion.metric)}
                  type="button"
                  className={styles.suggestionPill}
                  disabled={isFull}
                  onClick={() => onAddSeries({ entityId: suggestion.entityId, metric: suggestion.metric })}
                >
                  <span className={styles.suggestionText}>
                    <Text type="supporting" weight="semibold">{suggestion.name}</Text>{' '}
                    <Text type="supporting" color="secondary">{suggestion.metricLabel}</Text>
                  </span>
                  <PlusIcon width={14} height={14} className={styles.revealOnHover} />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
