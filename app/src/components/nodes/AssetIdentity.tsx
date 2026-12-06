import { Text } from '@astryxdesign/core/Text';
import { AssetLogo } from './AssetLogo';
import styles from './AssetIdentity.module.css';

interface AssetIdentityProps {
  id: string;
  name: string;
  type: string;
  logoUrl?: string;
}

// The one "logo left, name on top / type descriptor underneath" pattern —
// systematized (direct feedback, 2026-08-02) after it was hand-duplicated
// in EntityAssetTableCells.tsx's Asset cell and EntityAssetGrid.tsx's card
// header. Text/ellipsis behavior is identical in both contexts (a fixed-
// width table cell and a card that can still get narrow), so this always
// truncates rather than needing a variant prop for it.
export function AssetIdentity({ id, name, type, logoUrl }: AssetIdentityProps) {
  return (
    <div className={styles.root}>
      {logoUrl !== undefined ? <AssetLogo id={id} src={logoUrl} /> : <AssetLogo id={id} />}
      <div className={styles.text}>
        <Text type="body" weight="semibold" display="block" className={styles.truncate}>
          {name}
        </Text>
        <Text type="supporting" color="secondary" display="block" className={styles.truncate}>
          {type}
        </Text>
      </div>
    </div>
  );
}
