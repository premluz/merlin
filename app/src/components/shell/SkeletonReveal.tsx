import type { ReactNode } from 'react';
import { byRow, smart, type RevealContext, type RevealSpec } from 'skullet';
import { Skeleton, SkulletProvider } from 'skullet/react';
import styles from './SkeletonReveal.module.css';

interface SkeletonRevealProps<T> {
  /** Null while the first load is in flight; the skeleton shows until it lands. */
  data: T | null;
  /** Demo-shaped data the real component is measured from while loading. */
  sample: T;
  label?: string;
  children: (data: T) => ReactNode;
}

const DEFAULT_LABEL = 'Loading';

function requireSmart<K extends 'choose' | 'hold'>(key: K): NonNullable<RevealSpec[K]> {
  const value = smart[key];
  if (value === undefined) throw new Error(`skullet \`smart\` reveal lost its \`${key}\`; SkeletonReveal delegates to it`);
  return value;
}

const smartChoose = requireSmart('choose');
const SMART_HOLD_MS = requireSmart('hold');

// skullet's `smart` crossfades small content; Merlin wants the row-by-row
// entrance on every surface. smart still decides the cases where an entrance
// would be wrong: a load that beat the hold, the user mid-input, a refetch.
function chooseReveal(context: RevealContext): RevealSpec {
  const skipEntrance = context.input || context.refetch || context.waited < SMART_HOLD_MS;
  return skipEntrance ? smartChoose(context) : { order: byRow };
}

const ROW_REVEAL: RevealSpec = { hold: SMART_HOLD_MS, choose: chooseReveal };

// Must stay mounted across loading → ready: skullet animates the handoff from
// the measured skeleton to the content inside this one element.
export function SkeletonReveal<T>({ data, sample, label = DEFAULT_LABEL, children }: SkeletonRevealProps<T>) {
  return (
    <div className={styles.root}>
      <SkulletProvider reveal={ROW_REVEAL}>
        <Skeleton data={data} sample={sample} label={label}>
          {children}
        </Skeleton>
      </SkulletProvider>
    </div>
  );
}
