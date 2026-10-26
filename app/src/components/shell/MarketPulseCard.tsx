import type { ReactNode } from 'react';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { VStack, HStack, StackItem } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { Squares2X2Icon, DocumentTextIcon, MagnifyingGlassIcon, UserIcon } from '@heroicons/react/24/outline';
import { StatusTag } from '../nodes/StatusTag';
import styles from './MarketPulseCard.module.css';

export interface MarketPulseItem {
  id: string;
  headline: string;
  stake: string;
  intent: string;
  module: string;
  persona?: 'analyst' | 'risk-officer';
}

// Module glyphs match the sidebar's own (Discover = Squares2X2); research and
// investigate have no nav entry, so they take the nearest heroicons outline.
const MODULE_META: Record<string, { label: string; icon: ReactNode }> = {
  discover: { label: 'Discover', icon: <Squares2X2Icon width={16} height={16} /> },
  research: { label: 'Research', icon: <DocumentTextIcon width={16} height={16} /> },
  investigate: { label: 'Investigate', icon: <MagnifyingGlassIcon width={16} height={16} /> },
};

const PERSONA_LABEL: Record<NonNullable<MarketPulseItem['persona']>, string> = {
  analyst: 'Analyst',
  'risk-officer': 'Risk officer',
};

// Card anatomy after ElevenLabs' template cards (direct order, 2026-10-25):
// icon + title row, two-line description, then a row of outlined chips.
// Register law still holds (node-vocabulary.md Shell section: Surfaced and
// Investigated never share a row style): a surfaced card's stake keeps the
// voice face; an investigated one drops to the UI face and gains the
// "Investigated" tag in its chip row.
export function MarketPulseCard({
  item,
  isInvestigated,
  onSelect,
}: {
  item: MarketPulseItem;
  isInvestigated: boolean;
  onSelect: () => void;
}) {
  const module = MODULE_META[item.module];
  return (
    <ClickableCard
      label={isInvestigated ? `Open ${item.headline}` : item.headline}
      variant="default"
      className={`panelFlat ${styles.card}`}
      padding={4}
      onClick={onSelect}
    >
      <VStack gap={3}>
        <HStack gap={2} vAlign="start">
          {module && <span className={styles.moduleIcon}>{module.icon}</span>}
          <StackItem size="fill">
            <Text type="body" weight="medium">
              {item.headline}
            </Text>
          </StackItem>
        </HStack>
        <Text
          type="body"
          color="secondary"
          maxLines={2}
          className={isInvestigated ? undefined : styles.voice}
        >
          {item.stake}
        </Text>
        <HStack gap={2} vAlign="center" wrap="wrap">
          {module && <Token label={module.label} icon={module.icon} size="sm" className={styles.chip} />}
          {item.persona && (
            <Token
              label={PERSONA_LABEL[item.persona]}
              icon={<UserIcon width={16} height={16} />}
              size="sm"
              className={styles.chip}
            />
          )}
          {isInvestigated && <StatusTag label="Investigated" tone="ok" />}
        </HStack>
      </VStack>
    </ClickableCard>
  );
}
