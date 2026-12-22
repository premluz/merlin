import type { CSSProperties, ReactNode } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { Tooltip } from '@astryxdesign/core/Tooltip';
import { InformationCircleIcon } from '@heroicons/react/24/outline';
import type { PanelProps } from '../../contracts/props/panel';
import glowStyles from '../../theme/glow.module.css';
import { AiMark } from './AiMark';
import styles from './Panel.module.css';

// glow/glowColor (2026-08-19, direct feedback: "cards should easily also
// have gradient glow system as we have it defined") — kept OUTSIDE
// PanelPropsSchema, same posture as `children`: neither is scene-JSON
// serializable, so both live only in this intersection type, not the
// registry-validated Zod schema. Same wiring PanelWithAction.tsx now
// uses (that file's own comment has the fuller rationale) — the card
// itself owns the glow, whatever content renders inside it is unchanged.
//
// bordered (2026-08-19, same-round follow-up, direct feedback: "should
// have config for no border") — default true, matching the standing
// 2026-08-08 order ("every content block gets the identical bordered
// treatment," see theme.default.css's own panelFlat comment) unchanged
// for every existing caller. `bordered={false}` switches to
// panelFlatNoBorder (new sibling class, all 5 theme files) — same
// background, border removed. Kept outside PanelPropsSchema too, same
// non-serializable posture as glow/children. `isAiWritten` puts the AI
// mark beside the title when the whole panel is AI-written (2026-12-05);
// shell-only like `bordered`, not part of the scene contract.
export function Panel({
  title,
  source,
  glowTone,
  children,
  glow,
  glowColor,
  bordered = true,
  isAiWritten = false,
}: PanelProps & { children?: ReactNode; glow?: boolean; glowColor?: string; bordered?: boolean; isAiWritten?: boolean }) {
  const baseClass = bordered ? 'panelFlat' : 'panelFlatNoBorder';
  const hasAlertGlow = glowTone === 'alert';
  const hasGlow = Boolean(glow) || hasAlertGlow;
  const glowClasses = hasAlertGlow
    ? ` ${glowStyles.root} ${glowStyles.top} ${glowStyles.clipped} ${styles.alertGlow}`
    : glow
      ? ` ${glowStyles.root} ${glowStyles.bottom} ${glowStyles.clipped}`
      : '';
  return (
    <Card
      variant="default"
      padding={4}
      className={`${baseClass} cardPad ${styles.card}${glowClasses}`}
      {...(glow && !hasAlertGlow ? { style: { '--glow-strength': 'var(--tint-subtle)', ...(glowColor ? { '--glow-color': glowColor } : {}) } as React.CSSProperties } : {})}
    >
      <div className={hasGlow ? `${glowStyles.content} ${styles.inner}` : styles.inner}>
        {(title ?? source) && (
          <div className={styles.headerRow}>
            {title && (
              <Text type="label">
                {isAiWritten && <AiMark />}
                {title}
              </Text>
            )}
            {source && (
              <Tooltip content={source}>
                <button type="button" className={styles.source} aria-label={title ? `About ${title}: ${source}` : source}>
                  <Icon icon={InformationCircleIcon} size="xsm" />
                </button>
              </Tooltip>
            )}
          </div>
        )}
        <div className={styles.content}>{children}</div>
      </div>
    </Card>
  );
}
