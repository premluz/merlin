import { Token } from '@astryxdesign/core/Token';
import type { FilterSummaryProps } from '../../contracts/props/filter-summary';
import styles from './FilterSummary.module.css';

export function FilterSummary({ constraints }: FilterSummaryProps) {
  return (
    <div className={styles.root}>
      {constraints.map((constraint) => (
        <Token key={constraint} label={constraint} color="default" />
      ))}
    </div>
  );
}
