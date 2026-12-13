import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  CommandPalette,
  CommandPaletteFooter,
  CommandPaletteInput,
  useCommandPaletteContext,
} from '@astryxdesign/core/CommandPalette';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { Text } from '@astryxdesign/core/Text';
import { Kbd } from '@astryxdesign/core/Kbd';
import marketPulseJson from '../../../universe/marketPulse.json';
import { useCommandMenuStore } from '../../engine/stores/commandMenuStore';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { PAGES, usePageStore, type Page } from '../../engine/stores/pageStore';
import { buildThreads } from '../../engine/threads';
import { reopenThread } from '../../engine/openThread';
import { startNewInvestigation } from '../../engine/newInvestigation';
import { submitQuery } from '../../engine/submitQuery';
import { createActiveResolver } from '../../engine/resolver/activeResolver';
import { buildCommandSource, type CommandItem, type CommandScope } from './commandMenuItems';
import { config } from '../../config';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { useCommandMenuMorph } from './useCommandMenuMorph';
import styles from './CommandMenu.module.css';

const SCOPES: { value: CommandScope; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'assets', label: 'Assets' },
  { value: 'investigations', label: 'Investigations' },
  { value: 'pages', label: 'Pages' },
];

const PULSE_INTENTS = new Map(Object.values(marketPulseJson as Record<string, { id: string; intent: string }>).map((card) => [card.id, card.intent]));

const NO_LIVE_ASSETS: readonly MarketAsset[] = [];

function isPage(value: string): value is Page {
  return (PAGES as readonly string[]).includes(value);
}

function isScope(value: string): value is CommandScope {
  return SCOPES.some((scope) => scope.value === value);
}

// Scope chips ("I'm searching for…") live inside the palette so they can
// re-run the current query through the newly scoped source — the palette only
// bootstraps on open, so a source swap alone would leave stale results.
function ScopeChips({ scope, onScopeChange, inputRef }: { scope: CommandScope; onScopeChange: (scope: CommandScope) => void; inputRef: RefObject<HTMLInputElement | null> }) {
  const ctx = useCommandPaletteContext();
  const lastScope = useRef(scope);
  useEffect(() => {
    // Re-search only when the scope itself changed, not on every keystroke.
    if (lastScope.current === scope) return;
    lastScope.current = scope;
    ctx?.setSearch(ctx.search);
    // Back to the field, so typing continues after picking a scope.
    inputRef.current?.focus();
  }, [scope, ctx]);

  return (
    <div className={styles.scopes} data-morph-part="scopes">
      <Text type="supporting" color="secondary">
        I’m searching for…
      </Text>
      <ToggleButtonGroup label="Search scope" type="single" value={scope} onChange={(value) => value !== null && isScope(value) && onScopeChange(value)}>
        {SCOPES.map((option) => (
          <ToggleButton key={option.value} value={option.value} label={option.label}>
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

function CommandRow({ item }: { item: CommandItem }) {
  return (
    <span className={styles.row}>
      <span className={styles.icon}>{item.auxiliaryData?.icon}</span>
      <Text type="body" maxLines={1} className={styles.label}>
        {item.label}
      </Text>
      {item.auxiliaryData?.meta && (
        <Text type="supporting" color="secondary" maxLines={1} className={styles.meta}>
          {item.auxiliaryData.meta}
        </Text>
      )}
    </span>
  );
}

// Search & create (⌘K / Ctrl+K), 2026-10-25 — Attio-style launcher, built on
// Astryx's own CommandPalette (rule 5). Find any asset, jump to a page, reopen
// a recent investigation, start one from Market Pulse, or turn whatever you
// typed into a new investigation. Every action reuses an existing path
// (setPage, openEntityDetail, reopenThread, submitQuery, startNewInvestigation)
// — this file is UI only.
export function CommandMenu() {
  const isOpen = useCommandMenuStore((state) => state.isOpen);
  const setOpen = useCommandMenuStore((state) => state.setOpen);
  const turns = useSessionStore((state) => state.turns);
  const setPage = usePageStore((state) => state.setPage);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const [scope, setScope] = useState<CommandScope>('all');
  const inputRef = useRef<HTMLInputElement>(null);
  const resolver = useMemo(() => createActiveResolver(), []);
  const threads = useMemo(() => buildThreads(turns).slice(0, config.recent.count), [turns]);
  const dataMode = useDataModeStore((state) => state.dataMode);
  // Fetched on first open in live mode (shared cache with Discover); until it
  // lands, or if it fails, asset search has no rows rather than demo ones.
  const { remote: liveMarket } = useLiveMarketAssets(dataMode === 'live' && isOpen);
  const liveAssets = liveMarket.status === 'ready' ? liveMarket.data : NO_LIVE_ASSETS;
  const source = useMemo(() => buildCommandSource(threads, scope, dataMode, liveAssets), [threads, scope, dataMode, liveAssets]);
  const { dialogRef, requestClose } = useCommandMenuMorph(isOpen, setOpen);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (useCommandMenuStore.getState().isOpen) requestClose();
        else setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen, requestClose]);

  function run(id: string) {
    const [kind, ...rest] = id.split(':');
    const arg = rest.join(':');
    if (kind === 'new') startNewInvestigation();
    else if (kind === 'page' && isPage(arg)) setPage(arg);
    else if (kind === 'asset') openEntityDetail(arg);
    else if (kind === 'ask') void submitQuery(arg, resolver);
    else if (kind === 'pulse') {
      const intent = PULSE_INTENTS.get(arg);
      if (intent) void submitQuery(intent, resolver);
    } else if (kind === 'thread') {
      const thread = threads.find((candidate) => candidate.threadId === arg);
      if (thread) {
        setPage('home');
        reopenThread(thread);
      }
    }
  }

  return (
    <CommandPalette<CommandItem>
      ref={dialogRef}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (open) {
          setOpen(true);
          return;
        }
        requestClose();
        setScope('all');
      }}
      searchSource={source}
      label="Search and create"
      width={640}
      maxHeight={520}
      onValueChange={(id) => id && run(id)}
      input={
        <>
          <CommandPaletteInput ref={inputRef} placeholder="Search assets, investigations and pages — or ask anything…" />
          <ScopeChips scope={scope} onScopeChange={setScope} inputRef={inputRef} />
        </>
      }
      renderItem={(item) => <CommandRow item={item} />}
      emptySearchText="No matches in this scope"
      footer={
        <CommandPaletteFooter>
          <span className={styles.hints} data-morph-part="footer">
            <Kbd keys="↑↓" /> <Text type="supporting" color="secondary">navigate</Text>
            <Kbd keys="↵" /> <Text type="supporting" color="secondary">open</Text>
            <Kbd keys="esc" /> <Text type="supporting" color="secondary">close</Text>
          </span>
        </CommandPaletteFooter>
      }
    />
  );
}
