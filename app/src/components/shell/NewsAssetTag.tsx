import { Avatar } from '@astryxdesign/core/Avatar';
import { Token } from '@astryxdesign/core/Token';
import type { NewsAssetTag as NewsAssetTagData } from '../../engine/liveData/newsEnrichment';
import { usePageStore } from '../../engine/stores/pageStore';
import { assetLogoSrc } from '../nodes/AssetLogo';
import { TrendDelta } from '../nodes/TrendDelta';

const LOGO_SIZE = 16;

// An asset a headline names, with its 24h change; activating it opens that
// asset's detail page, the same call Discover's cards make. TrendDelta is the
// app's one percentage component, so the tag reads like every other delta.
// Token's own click target is a sibling button, which ClickableCard's row
// keeps independent of the article link.
export function NewsAssetTag({ tag }: { tag: NewsAssetTagData }) {
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const logoSrc = tag.logoUrl ?? assetLogoSrc(tag.id);
  return (
    <Token
      size="sm"
      onClick={() => openEntityDetail(tag.id)}
      label={tag.ticker}
      icon={
        logoSrc !== undefined ? (
          <Avatar size={LOGO_SIZE} src={logoSrc} name={tag.ticker} alt="" />
        ) : (
          <Avatar size={LOGO_SIZE} name={tag.ticker} alt="" />
        )
      }
      endContent={<TrendDelta value={tag.changePct} />}
    />
  );
}
