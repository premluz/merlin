import { Text } from '@astryxdesign/core/Text';
import styles from './ComposerDisclaimer.module.css';

export const COMPOSER_DISCLAIMER = 'Merlin can be wrong. Check before you act; not investment advice.';

// One line under every composer (Home and the chat pane), 2026-12-02: the
// product answers questions about prices, risk and holdings, so the limit of
// those answers is stated where the question is asked, not buried in Settings.
export function ComposerDisclaimer() {
  return (
    <div className={styles.disclaimer}>
      <Text type="supporting" color="secondary">
        {COMPOSER_DISCLAIMER}
      </Text>
    </div>
  );
}
