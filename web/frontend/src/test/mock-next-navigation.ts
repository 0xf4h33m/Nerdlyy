import { vi } from 'vitest';

// Client components call the App Router navigation hooks; jsdom mounts no
// router. Every test shares one mock; navigation calls are recorded on the
// exported spies and `setTestPathname` rewires route-dependent rendering.
export const routerReplace = vi.fn();
export const routerPush = vi.fn();
let currentPathname = '/';

export function setTestPathname(pathname: string) {
  currentPathname = pathname;
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: (...args: unknown[]) => routerReplace(...(args as [])),
    push: (...args: unknown[]) => routerPush(...(args as [])),
    refresh: vi.fn(),
    back: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => currentPathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
  useSelectedLayoutSegment: () => null,
  useSelectedLayoutSegments: () => [],
  useParams: () => ({}),
}));
