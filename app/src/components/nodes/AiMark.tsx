import { useId } from 'react';
import { SparklesIcon } from '@heroicons/react/24/solid';
import styles from './AiMark.module.css';

// Phase 37 (2026-12-05): the one mark for AI-written text, placed before the
// first word of an AI note, or beside a section title when the whole section
// is AI-written. The gradient's stops take their colour from
// --ai-mark-from/--ai-mark-to through CSS, so no colour lives here.
export function AiMark() {
  const gradientId = `ai-mark-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <span className={styles.root} aria-hidden="true">
      <svg className={styles.defs} focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" className={styles.from} />
            <stop offset="1" className={styles.to} />
          </linearGradient>
        </defs>
      </svg>
      <SparklesIcon className={styles.glyph} fill={`url(#${gradientId})`} />
    </span>
  );
}
