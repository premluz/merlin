import { Avatar } from '@astryxdesign/core/Avatar';
import { Token } from '@astryxdesign/core/Token';
import type { NewsAssetTag as NewsAssetTagData } from '../../engine/liveData/newsEnrichment';
import { assetLogoSrc } from '../nodes/AssetLogo';
import { TrendDelta } from '../nodes/TrendDelta';

const LOGO_SIZE = 16;

// An asset a headline names, with its 24h change. TrendDelta is the app's one
// percentage component, so the tag reads like every other delta.
export function NewsAssetTag({ tag }: { tag: NewsAssetTagData }) {
  return (
    <Token
      size="sm"
      label={tag.ticker}
      icon={<Avatar size={LOGO_SIZE} src={tag.logoUrl ?? assetLogoSrc(tag.id)} name={tag.ticker} alt="" />}
      endContent={<TrendDelta value={tag.changePct} />}
    />
  );
}
