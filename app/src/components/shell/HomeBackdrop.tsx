import { DOT_FIELD, buildDust, circlesPath, dotsPath } from './homeDots';
import styles from './HomeBackdrop.module.css';
import washStyles from './HomeWash.module.css';

// Computed once: the field is the same for every mount.
const FIELD = buildDust();
const REST_PATH = dotsPath(FIELD.rest);
const VIEW_BOX = `0 0 ${DOT_FIELD.width} ${DOT_FIELD.height}`;
// A clip path in bounding-box units fits whatever size the field is drawn at.
const CLIP_SCALE = `scale(${1 / DOT_FIELD.width} ${1 / DOT_FIELD.height})`;
// Each set's dots are dealt between streams: on leaving, every stream rises
// its own short way on its own delay (HomeWash.module.css), the dot engine's
// stream, so neighbouring dots part company instead of moving as a sheet.
const STREAMS = [0, 1, 2, 3];
// One window of dots per set. The ids are fixed, not useId's: the stylesheet
// names them (.setOne … in HomeBackdrop.module.css), and every mount draws
// the same dots.
const SETS = [
  { id: 'home-dust-0', set: styles.setOne, pace: styles.paceOne },
  { id: 'home-dust-1', set: styles.setTwo, pace: styles.paceTwo },
  { id: 'home-dust-2', set: styles.setThree, pace: styles.paceThree },
].map((entry, index) => {
  const dots = FIELD.groups[index] ?? [];
  return { ...entry, streams: STREAMS.map((stream) => circlesPath(dots.filter((_, dot) => dot % STREAMS.length === stream))) };
});
// The moving fields a set of dots looks onto: two veils of light, then colour.
const FIELDS = (
  <div className={styles.veilA}>
    <div className={styles.veilB}>
      <div className={styles.tint} />
    </div>
  </div>
);

export function HomeBackdrop() {
  return (
    <div className={washStyles.backdrop} aria-hidden="true">
      <div className={styles.aurora}>
        <span className={`${styles.band} ${styles.bandOne}`} />
        <span className={`${styles.band} ${styles.bandTwo}`} />
        <span className={`${styles.band} ${styles.bandThree}`} />
        <span className={`${styles.band} ${styles.bandFour}`} />
      </div>
      <div className={styles.dots}>
        <svg className={styles.rest} viewBox={VIEW_BOX}>
          <path d={REST_PATH} strokeWidth={DOT_FIELD.radius * 2} strokeLinecap="round" fill="none" />
        </svg>
        <svg className={styles.clips}>
          <defs>
            {SETS.map(({ id, streams }) => (
              <clipPath key={id} id={id} clipPathUnits="objectBoundingBox" transform={CLIP_SCALE}>
                {streams.map((d, stream) => <path key={stream} className={washStyles.stream} d={d} />)}
              </clipPath>
            ))}
          </defs>
        </svg>
        <div className={`${styles.haze} ${styles.paceOne}`}>{FIELDS}</div>
        {SETS.map(({ id, set, pace }) => (
          <div key={id} className={washStyles.lit}>
            <div className={`${styles.set} ${set} ${pace}`}>{FIELDS}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
