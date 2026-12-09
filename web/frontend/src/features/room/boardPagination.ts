export type BoardPageBoundary = {
  start: number;
  end: number;
};

/**
 * Return the last board page that has actually received visible source text.
 * The canvas paginates the complete answer before its typewriter reveal reaches
 * the later pages, so page count alone must never be used as the active page.
 */
export function getRevealedBoardPageIndex(
  pages: readonly BoardPageBoundary[],
  visibleUtf16Length: number,
): number {
  if (pages.length <= 1) return 0;

  const visibleLength = Number.isFinite(visibleUtf16Length)
    ? Math.max(0, visibleUtf16Length)
    : 0;
  let revealedPageIndex = 0;

  for (let index = 1; index < pages.length; index += 1) {
    const page = pages[index];
    if (!page || visibleLength <= page.start) break;
    revealedPageIndex = index;
  }

  return revealedPageIndex;
}
