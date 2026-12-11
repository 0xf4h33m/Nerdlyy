import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from './SiteHeader';

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../../lib/supabase/browser', () => ({
  createSupabaseBrowserClient: () => ({ auth: authMocks }),
}));

describe('SiteHeader', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('shows separate sign-in and sign-up actions for signed-out visitors', () => {
    render(<SiteHeader />);

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin');
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/signup');
  });

  it('puts Profile in the account dropdown instead of making the avatar a profile link', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key');
    authMocks.getSession.mockResolvedValueOnce({
      data: { session: { user: { id: 'learner-1', email: 'alex@example.com', user_metadata: { full_name: 'Alex Example' } } } },
    });
    authMocks.onAuthStateChange.mockReturnValueOnce({ data: { subscription: { unsubscribe: vi.fn() } } });
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      return {
        ok: true,
        json: async () => url.includes('/api/profile')
          ? { profile: { display_name: 'Alex Example', avatar_url: null } }
          : { isAdmin: false },
      };
    }));

    const user = userEvent.setup();
    render(<SiteHeader />);

    const accountButton = await screen.findByRole('button', { name: /Alex/i });
    expect(screen.queryByRole('link', { name: 'Open your profile' })).not.toBeInTheDocument();
    await user.click(accountButton);

    expect(await screen.findByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('link', { name: 'Achievements' })).toHaveAttribute('href', '/achievements');
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });
  it('opens the mobile navigation, moves focus, and closes on Escape', async () => {
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
    const user = userEvent.setup();

    render(<SiteHeader />);

    // The toggle is visually hidden at desktop widths by CSS; jsdom reports the
    // desktop media query, so query its accessible label directly.
    const toggle = screen.getByLabelText('Open menu');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const mobileNav = screen.getByRole('navigation', { name: 'Mobile' });
    expect(mobileNav).toBeInTheDocument();
    expect(within(mobileNav).getByRole('link', { name: 'Home' })).toHaveFocus();

    const connectLink = within(mobileNav).getByRole('link', { name: 'Nerdlyy Connect' });
    const specialsGroup = within(mobileNav).getByText('NERDLYY SPECIALS').parentElement;
    const communityGroup = within(mobileNav).getByText('COMMUNITY').parentElement;
    expect(specialsGroup).not.toBeNull();
    expect(communityGroup).not.toBeNull();
    expect(within(specialsGroup!).getByRole('link', { name: 'Nerdlyy Connect' })).toBe(connectLink);
    expect(within(communityGroup!).queryByRole('link', { name: 'Nerdlyy Connect' })).not.toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('navigation', { name: 'Mobile' })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});
