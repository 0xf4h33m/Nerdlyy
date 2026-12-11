// Treat a fenced block containing only display equations as math, not code.
// This protects formulas emitted inside ``` / ```text / ```latex wrappers
// while leaving genuine code samples in monospace blocks.
function isDisplayMathOnlyFenceBody(bodyLines: string[]): boolean {
  const lines = bodyLines.map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return false;

  let index = 0;
  let expressionCount = 0;
  while (index < lines.length) {
    const line = lines[index]!;

    if (line === '$$' || line === '\\[') {
      const closer = line === '$$' ? '$$' : '\\]';
      let closingIndex = index + 1;
      while (closingIndex < lines.length && lines[closingIndex] !== closer) {
        closingIndex += 1;
      }
      if (closingIndex >= lines.length
        || !lines.slice(index + 1, closingIndex).some((part) => part.trim())) {
        return false;
      }
      expressionCount += 1;
      index = closingIndex + 1;
      continue;
    }

    if (/^\$\$[\s\S]+?\$\$$/u.test(line) || /^\\\[[\s\S]+\\\]$/u.test(line)) {
      expressionCount += 1;
      index += 1;
      continue;
    }

    return false;
  }

  return expressionCount > 0;
}

// Only fence lines are skipped; equation source remains unchanged for KaTeX.
export function findMathOnlyFenceLineIndexes(lines: string[]): Set<number> {
  const fenceLines = new Set<number>();

  for (let openingIndex = 0; openingIndex < lines.length; openingIndex += 1) {
    const opening = lines[openingIndex]!.trim();
    if (!/^```(?:[\w-]+)?\s*$/u.test(opening)) continue;

    let closingIndex = openingIndex + 1;
    while (closingIndex < lines.length && lines[closingIndex]!.trim() !== '```') {
      closingIndex += 1;
    }

    // Pagination may cut a fenced math block between its opener and closer.
    // In that case the visible page contains an opener followed only by equations.
    if (closingIndex >= lines.length) {
      if (isDisplayMathOnlyFenceBody(lines.slice(openingIndex + 1))) {
        fenceLines.add(openingIndex);
      }
      continue;
    }

    if (isDisplayMathOnlyFenceBody(lines.slice(openingIndex + 1, closingIndex))) {
      fenceLines.add(openingIndex);
      fenceLines.add(closingIndex);
      openingIndex = closingIndex;
    }
  }

  return fenceLines;
}
