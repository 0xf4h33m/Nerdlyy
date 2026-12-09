import { describe, expect, it } from 'vitest';
import sitemap from '../../app/sitemap';
import nextConfig from '../../next.config';
import { challengeBank } from '../features/arena/challengeBank';
import { getComputerPracticeOnlyIds } from '../features/computer/computerPracticeSeo';

describe('public SEO sitemap and robots rules', () => {
  it('submits all curriculum hubs and every challenge URL using each page’s canonical path', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain('https://nerdlyy.tech/physics/curriculum');
    expect(urls).toContain('https://nerdlyy.tech/maths/curriculum');
    expect(urls).toContain('https://nerdlyy.tech/computer/curriculum');
    expect(urls).toContain('https://nerdlyy.tech/challenges');
    expect(urls).not.toContain('https://nerdlyy.tech/computer/labs');

    for (const id of [...Object.keys(challengeBank.byId), ...getComputerPracticeOnlyIds(Object.keys(challengeBank.byId))]) {
      expect(urls).toContain('https://nerdlyy.tech/computer/labs/' + encodeURIComponent(id));
    }
  });

  it('uses unique absolute canonical URLs and valid last-modified values', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(entries.every((entry) => entry.url.startsWith('https://nerdlyy.tech/'))).toBe(true);
    expect(entries.every((entry) => entry.lastModified instanceof Date && !Number.isNaN(entry.lastModified.getTime()))).toBe(true);
  });

  it('marks the bare live arena route noindex, not only its subpaths', async () => {
    const headers = await nextConfig.headers?.();
    const arenaRules = headers?.filter((rule) => rule.source === '/arena') ?? [];
    expect(arenaRules.some((rule) => rule.headers.some((header) =>
      header.key === 'X-Robots-Tag' && header.value === 'noindex, nofollow',
    ))).toBe(true);
    const nestedRules = headers?.filter((rule) => rule.source === '/arena/:path*') ?? [];
    expect(nestedRules.some((rule) => rule.headers.some((header) =>
      header.key === 'X-Robots-Tag' && header.value === 'noindex, nofollow',
    ))).toBe(true);
  });
});
