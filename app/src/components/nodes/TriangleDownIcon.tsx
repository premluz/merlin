import type { SVGProps } from 'react';

// Direction marker for a change (down): a small filled triangle, replacing
// the arrow glyphs (direct order, 2026-12-05: "triangle green up and red
// down, small one, not arrows"). An IconType like DocumentIcon.tsx (24x24
// box, currentColor), so Icon sizes it and the caller's tone colours it.
// Half the box wide, so it reads as a marker beside the figure, not a glyph.
export function TriangleDownIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 16.5 6 7.5h12z" />
    </svg>
  );
}
