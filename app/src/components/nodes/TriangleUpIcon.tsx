import type { SVGProps } from 'react';

// Direction marker for a change (up): a small filled triangle, replacing
// the arrow glyphs (direct order, 2026-12-05: "triangle green up and red
// down, small one, not arrows"). An IconType like DocumentIcon.tsx (24x24
// box, currentColor), so Icon sizes it and the caller's tone colours it.
// Half the box wide, so it reads as a marker beside the figure, not a glyph.
export function TriangleUpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 7.5 18 16.5H6z" />
    </svg>
  );
}
