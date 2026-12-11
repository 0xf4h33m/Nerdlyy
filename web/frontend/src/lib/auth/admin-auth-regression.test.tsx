import { beforeEach, describe, expect, it, vi } from 'vitest';

// The regression: /admin, /admin/* and /presentation used to throw Supabase's
// AuthSessionMissingError for every signed-out visitor, producing a 500 page
// instead of the sign-in redirect. These tests call the real server
// components with a mocked Supabase client and assert the session-missing
// error falls through to redirect(), while genuine auth failures still throw.

vi.mock('../supabase/server', () => ({
  createSupabaseServerClient: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error('NEXT_REDIRECT:' + path);
  },
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

vi.mock('../../../app/admin/AdminWorkspace', () => ({
  AdminWorkspace: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../../app/admin/AdminManagement', () => ({
  AdminManagement: () => <div />,
}));
vi.mock('../../../app/presentation/PresentationDeck', () => ({
  PresentationDeck: () => <div />,
}));

import { createSupabaseServerClient } from '../supabase/server';
import AdminLayout from '../../../app/admin/layout';
import { AdminToolPage } from '../../../app/admin/AdminToolPage';
import PresentationPage from '../../../app/presentation/page';

type SupabaseMock = ReturnType<typeof createSupabaseServerClient extends () => Promise<infer T> ? () => T : never>;

function mockSupabaseSession(options: {
  getUser: { data: { user: unknown }; error?: { name: string; message?: string } | null };
  isAdmin?: boolean;
  adminError?: object | null;
}) {
  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue(options.getUser),
    },
    rpc: vi.fn().mockResolvedValue({ data: options.isAdmin === undefined ? null : options.isAdmin, error: options.adminError ?? null }),
  };
  vi.mocked(createSupabaseServerClient).mockReset();
  vi.mocked(createSupabaseServerClient).mockResolvedValue(client as Awaited<ReturnType<typeof createSupabaseServerClient>>);
  return client as unknown as SupabaseMock;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('signed-out auth gate in admin and presentation server components', () => {
  it('redirects a session-missing visitor to sign in instead of throwing (admin layout)', async () => {
    mockSupabaseSession({
      getUser: { data: { user: null }, error: { name: 'AuthSessionMissingError' } },
    });
    await expect(AdminLayout({ children: <p>x</p> })).rejects.toThrow('NEXT_REDIRECT:/signin?next=/admin');
  });

  it('redirects a session-missing visitor to sign in instead of throwing (admin tool pages)', async () => {
    mockSupabaseSession({
      getUser: { data: { user: null }, error: { name: 'AuthSessionMissingError' } },
    });
    await expect(AdminToolPage({ view: 'users' })).rejects.toThrow('NEXT_REDIRECT:/signin?next=/admin/users');
  });

  it('redirects a session-missing visitor to sign in instead of throwing (presentation)', async () => {
    mockSupabaseSession({
      getUser: { data: { user: null }, error: { name: 'AuthSessionMissingError' } },
    });
    await expect(PresentationPage()).rejects.toThrow('NEXT_REDIRECT:/signin?next=/presentation');
  });

  it('still throws for genuine auth backend failures (fail-closed)', async () => {
    mockSupabaseSession({
      getUser: { data: { user: null }, error: { name: 'AuthRetryableFetchError', message: 'network down' } },
    });
    await expect(AdminLayout({ children: <p>x</p> })).rejects.toThrow('network down');
    await expect(PresentationPage()).rejects.toThrow('network down');
  });

  it('redirects cleanly when there is simply no user and no error', async () => {
    mockSupabaseSession({ getUser: { data: { user: null }, error: null } });
    await expect(AdminLayout({ children: <p>x</p> })).rejects.toThrow('NEXT_REDIRECT:/signin?next=/admin');
  });

  it('renders the workspace for an authenticated admin and 404s non-admins', async () => {
    mockSupabaseSession({
      getUser: { data: { user: { id: 'u1', email: 'admin@nerdlyy.tech' } }, error: null },
      isAdmin: true,
    });
    const rendered = await AdminLayout({ children: <p>x</p> });
    expect(rendered).toBeTruthy();

    mockSupabaseSession({
      getUser: { data: { user: { id: 'u2', email: 'learner@nerdlyy.tech' } }, error: null },
      isAdmin: false,
    });
    await expect(AdminToolPage({ view: 'ai' })).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
