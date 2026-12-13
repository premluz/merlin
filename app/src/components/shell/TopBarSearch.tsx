import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Kbd } from '@astryxdesign/core/Kbd';
import { Text } from '@astryxdesign/core/Text';
import { useCommandMenuStore } from '../../engine/stores/commandMenuStore';
import { MORPH_ORIGIN_ATTRIBUTE } from './useCommandMenuMorph';
import styles from './TopBarSearch.module.css';

const PLACEHOLDER = 'Search everything…';

// Always-visible search in the top bar's centre (2026-12-08, direct order,
// reference: ElevenLabs), replacing the sidebar's Search item. It is a
// trigger, not a field: typing happens in the same command menu ⌘K opens.
// Astryx's Button centres its label, so the field look is built here.
export function TopBarSearch() {
  const setCommandMenuOpen = useCommandMenuStore((state) => state.setOpen);
  const isCommandMenuOpen = useCommandMenuStore((state) => state.isOpen);
  const originProps = { [MORPH_ORIGIN_ATTRIBUTE]: '' };
  return (
    <button
      type="button"
      className={styles.root}
      onClick={() => setCommandMenuOpen(true)}
      aria-haspopup="dialog"
      aria-expanded={isCommandMenuOpen}
      data-testid="top-bar-search"
      {...originProps}
    >
      <MagnifyingGlassIcon width={16} height={16} className={styles.icon} aria-hidden="true" />
      <Text type="body" color="secondary" className={styles.placeholder}>
        {PLACEHOLDER}
      </Text>
      <Kbd keys="mod+k" />
    </button>
  );
}
