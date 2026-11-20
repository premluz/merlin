import type { ReactNode } from 'react';
import type { SearchableItem } from '@astryxdesign/core/Typeahead';
import { createStaticSource } from '@astryxdesign/core/Typeahead';
import { Icon } from '@astryxdesign/core/Icon';
import { ArrowTrendingUpIcon, ClockIcon, SparklesIcon } from '@heroicons/react/24/outline';
import marketPulseJson from '../../../universe/marketPulse.json';
import type { DataMode } from '../../engine/stores/dataModeStore';
import { LANDING_SUGGESTIONS } from './landingSuggestions';
import entitiesJson from '../../../universe/entities.json';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import type { ThreadSummary } from '../../engine/threads';
import type { Page } from '../../engine/stores/pageStore';
import { AssetLogo } from '../nodes/AssetLogo';
import { NAV_ITEMS, PlusIcon, SETTINGS_ITEM } from './sidebarNavItems';
import { config } from '../../config';

export type CommandScope = 'all' | 'assets' | 'investigations' | 'pages';

export interface CommandAux {
  group: string;
  scope: Exclude<CommandScope, 'all'>;
  meta?: string;
  icon: ReactNode;
  keywords: string[];
}

export type CommandItem = SearchableItem<CommandAux>;

interface MarketPulseCard {
  id: string;
  headline: string;
  intent: string;
  module: string;
}

interface UniverseEntityRecord {
  kind?: string;
  entity?: { id: string; name: string; type: string };
}

// Matches Discover's own grid fill, so every card you can browse you can find.
const CARDS_PER_CATEGORY = 12;

const glyph = (component: Parameters<typeof Icon>[0]['icon']) => <Icon icon={component} size="sm" color="secondary" />;

function pageItems(): CommandItem[] {
  const live: readonly Page[] = config.prototype.livePages;
  return [...NAV_ITEMS, SETTINGS_ITEM].filter((item) => live.includes(item.page)).map((item) => ({
    id: `page:${item.page}`,
    label: item.label,
    auxiliaryData: { group: 'Go to', scope: 'pages', icon: item.icon, keywords: ['page', 'open', 'go'] },
  }));
}

// Live mode asks live questions (the landing's own three); the Market Pulse
// cards state facts about the demo universe and stay in demo mode.
function suggestedItems(dataMode: DataMode): CommandItem[] {
  if (dataMode === 'live') {
    return LANDING_SUGGESTIONS.live.map((suggestion) => ({
      id: `ask:${suggestion.intent}`,
      label: suggestion.headline,
      auxiliaryData: { group: 'Suggested investigations', scope: 'investigations', meta: 'Live data', icon: glyph(ArrowTrendingUpIcon), keywords: [suggestion.intent] },
    }));
  }
  return Object.values(marketPulseJson as Record<string, MarketPulseCard>).map((card) => ({
    id: `pulse:${card.id}`,
    label: card.headline,
    auxiliaryData: { group: 'Suggested investigations', scope: 'investigations', meta: 'Market Pulse', icon: glyph(ArrowTrendingUpIcon), keywords: [card.intent, card.module] },
  }));
}

// Live mode searches the live list Discover shows (name or ticker), so every
// hit opens a real detail page; the demo universe stays out of it.
function liveAssetItems(liveAssets: readonly MarketAsset[]): CommandItem[] {
  return liveAssets.map((asset) => ({
    id: `asset:${asset.id}`,
    label: asset.name,
    auxiliaryData: {
      group: 'Assets',
      scope: 'assets',
      meta: asset.symbol ?? asset.type,
      icon: asset.logoUrl !== undefined ? <AssetLogo id={asset.id} src={asset.logoUrl} /> : <AssetLogo id={asset.id} />,
      keywords: [asset.type, ...(asset.symbol !== undefined ? [asset.symbol] : [])],
    },
  }));
}

// Discover's assets (real + filler) plus every other universe entity — one
// row per id, so anything Discover or a scene can name is searchable.
function demoAssetItems(): CommandItem[] {
  const seen = new Set<string>();
  const items: CommandItem[] = [];
  const add = (id: string, name: string, type: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    items.push({
      id: `asset:${id}`,
      label: name,
      auxiliaryData: { group: 'Assets', scope: 'assets', meta: type, icon: <AssetLogo id={id} />, keywords: [type] },
    });
  };
  for (const asset of getMockFilledAssets(getMarketAssets(), CARDS_PER_CATEGORY)) add(asset.id, asset.name, asset.type);
  for (const record of Object.values(entitiesJson as Record<string, UniverseEntityRecord>)) {
    if (record.kind === 'entity' && record.entity) add(record.entity.id, record.entity.name, record.entity.type);
  }
  return items;
}

function recentItems(threads: ThreadSummary[]): CommandItem[] {
  return threads.map((thread) => ({
    id: `thread:${thread.threadId}`,
    label: thread.title,
    auxiliaryData: { group: 'Recent', scope: 'investigations', meta: 'Investigation', icon: glyph(ClockIcon), keywords: [] },
  }));
}

const newItem: CommandItem = {
  id: 'new',
  label: 'New investigation',
  auxiliaryData: { group: 'Create', scope: 'investigations', icon: glyph(PlusIcon), keywords: ['start', 'create', 'blank'] },
};

const askItem = (query: string): CommandItem => ({
  id: `ask:${query}`,
  label: `Investigate “${query}”`,
  auxiliaryData: { group: 'Create', scope: 'investigations', meta: 'Ask Merlin', icon: glyph(SparklesIcon), keywords: [] },
});

// Search & create source (2026-10-25). Empty query: a curated start set
// (Create, Suggested, Go to, Recent) — assets only appear once you type, so
// the opening view stays short. Typing: an "Investigate '<query>'" row first
// (any text can become an investigation), then every match. Scope narrows
// both views.
export function buildCommandSource(threads: ThreadSummary[], scope: CommandScope, dataMode: DataMode, liveAssets: readonly MarketAsset[]) {
  const inScope = (item: CommandItem) => scope === 'all' || item.auxiliaryData?.scope === scope;
  const assets = dataMode === 'live' ? liveAssetItems(liveAssets) : demoAssetItems();
  const searchable = [newItem, ...suggestedItems(dataMode), ...pageItems(), ...recentItems(threads), ...assets].filter(inScope);
  const start = [newItem, ...suggestedItems(dataMode), ...pageItems(), ...recentItems(threads)].filter(inScope);
  const matcher = createStaticSource(searchable, { keywords: (item) => [item.auxiliaryData?.meta ?? '', ...(item.auxiliaryData?.keywords ?? [])] });
  return {
    async search(query: string): Promise<CommandItem[]> {
      const trimmed = query.trim();
      if (!trimmed) return start;
      const matches = await matcher.search(trimmed);
      return scope === 'all' || scope === 'investigations' ? [askItem(trimmed), ...matches] : matches;
    },
    bootstrap(): CommandItem[] {
      return start;
    },
  };
}
