import type { MouseEvent } from "react";

// Same delegated-listener shape as entityLinkClick: a registry node (the
// limit-summary link) only carries `data-view-target`; the shell decides
// what that view change means (rule 7).
export function resolveClickedViewTarget(event: MouseEvent<HTMLElement>): string | null {
  const target = (event.target as HTMLElement).closest("[data-view-target]");
  return target?.getAttribute("data-view-target") ?? null;
}

export function resolveClickedExploreQuery(event: MouseEvent<HTMLElement>): string | null {
  const target = (event.target as HTMLElement).closest("[data-explore-query]");
  return target?.getAttribute("data-explore-query") ?? null;
}
