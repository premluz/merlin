import { BoltIcon, HandRaisedIcon } from '@heroicons/react/24/outline';
import { DropdownMenu, DropdownMenuItem } from '@astryxdesign/core/DropdownMenu';
import { Icon } from '@astryxdesign/core/Icon';
import { useApprovalModeStore, type ApprovalMode } from '../../engine/stores/approvalModeStore';
import styles from './ApprovalModeMenu.module.css';

const MODES: Record<ApprovalMode, { trigger: string; label: string; description: string; icon: typeof HandRaisedIcon }> = {
  ask: {
    trigger: 'Ask',
    label: 'Ask for approval',
    description: 'Merlin checks in before any step that acts on your behalf.',
    icon: HandRaisedIcon,
  },
  skip: {
    trigger: 'Skip',
    label: 'Skip approvals',
    description: 'Merlin runs the full investigation without pausing to confirm.',
    icon: BoltIcon,
  },
};

// Composer footer action (2026-10-04, direct order), adopted from Astryx's
// ChatComposerFooterActions block: ghost md DropdownMenu trigger with a
// leading icon. Compound mode (DropdownMenuItem children) rather than the
// data-driven `items` array, because only DropdownMenuItem carries the
// `description` line under each option (Astryx's DropdownMenuItemShowcase
// block). The block's Settings menu and mic button are not adopted — they
// have no Merlin behaviour behind them.
export function ApprovalModeMenu() {
  const mode = useApprovalModeStore((state) => state.mode);
  const setMode = useApprovalModeStore((state) => state.setMode);
  const active = MODES[mode];

  return (
    <DropdownMenu
      button={{
        label: active.trigger,
        variant: 'ghost',
        size: 'md',
        icon: <Icon icon={active.icon} size="sm" />,
        children: active.trigger,
        className: styles.trigger,
      }}
      menuWidth={280}
      placement="above"
    >
      {(Object.keys(MODES) as ApprovalMode[]).map((key) => (
        <DropdownMenuItem
          key={key}
          icon={MODES[key].icon}
          label={MODES[key].label}
          description={MODES[key].description}
          {...(key === mode ? { endContent: <Icon icon="check" size="sm" /> } : {})}
          onClick={() => setMode(key)}
        />
      ))}
    </DropdownMenu>
  );
}
