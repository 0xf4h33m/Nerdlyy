import { describe, expect, it } from 'vitest';
import { getRevealedBoardPageIndex } from './boardPagination';

const pages = [
  { start: 0, end: 90 },
  { start: 90, end: 180 },
  { start: 180, end: 240 },
] as const;

describe('board reveal pagination', () => {
  it('keeps the first page active while later pages are only precomputed', () => {
    expect(getRevealedBoardPageIndex(pages, 0)).toBe(0);
    expect(getRevealedBoardPageIndex(pages, 45)).toBe(0);
    expect(getRevealedBoardPageIndex(pages, 90)).toBe(0);
  });

  it('moves to the next page only after its first source character is revealed', () => {
    expect(getRevealedBoardPageIndex(pages, 91)).toBe(1);
    expect(getRevealedBoardPageIndex(pages, 180)).toBe(1);
    expect(getRevealedBoardPageIndex(pages, 181)).toBe(2);
  });

  it('lands on the final page when the complete answer has been revealed', () => {
    expect(getRevealedBoardPageIndex(pages, 240)).toBe(2);
    expect(getRevealedBoardPageIndex(pages.slice(0, 1), 240)).toBe(0);
  });

  it('handles invalid or negative reveal offsets safely', () => {
    expect(getRevealedBoardPageIndex(pages, -10)).toBe(0);
    expect(getRevealedBoardPageIndex(pages, Number.NaN)).toBe(0);
  });
});
