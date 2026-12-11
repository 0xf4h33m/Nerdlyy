import { createElement } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, expect, it, afterEach } from 'vitest';
import { routerReplace } from '../../../test/mock-next-navigation';
import SignInPage from './SignInPage';

vi.mock('@marsidev/react-turnstile', () => ({
  Turnstile: () => createElement('div', { 'data-testid': 'turnstile-widget' }),
}));

describe('SignInPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('validates each field and never claims an account was created', async () => {
    // The Turnstile status probe and the Supabase auth call cannot reach real
    // services in tests; answer both locally so the interactive form renders.
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) => {
      const url = typeof input === 'string' ? input : String((input as { url?: string }).url ?? '');
      if (url.includes('/api/auth/turnstile/status')) {
        return { ok: true, status: 200, json: async () => ({ enabled: false, misconfigured: false }) };
      }
      return { ok: false, status: 503, json: async () => ({ error: 'unavailable' }) };
    }));

    const user = userEvent.setup();

    const { container } = render(<SignInPage />);
    expect(container.textContent).not.toContain('Google sign-in requests only basic account identity');
    expect(container.textContent).not.toContain('Educational AI requests are processed separately');

    const submit = async () => {
      await user.click(screen.getByRole('button', { name: 'Sign in' }));
    };

    // Validation reports one problem at a time, most critical first.
    await submit();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email'), 'student@example.com');
    await submit();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();

    // With credentials against unreachable services, the page must not
    // navigate away or present any success claim.
    await user.type(screen.getByLabelText('Password'), 'longenough');
    await submit();

    expect(routerReplace).not.toHaveBeenCalled();
    expect(screen.queryByText(/account was created/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/signed in as|you're in|redirecting/i)).not.toBeInTheDocument();
  });

  it('uses the native disabled state until the Turnstile challenge is completed', async () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'test-turnstile-site-key');
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) => {
      const url = typeof input === 'string' ? input : String((input as { url?: string }).url ?? '');
      if (url.includes('/api/auth/turnstile/status')) {
        return { ok: true, status: 200, json: async () => ({ enabled: true, misconfigured: false }) };
      }
      return { ok: false, status: 503, json: async () => ({ error: 'unavailable' }) };
    }));

    render(<SignInPage />);

    const submit = screen.getByRole('button', { name: 'Sign in' });
    await waitFor(() => expect(submit).toBeDisabled());
    expect(submit).toHaveAttribute('disabled');
    expect(screen.getByTestId('turnstile-widget')).toBeInTheDocument();
    expect(screen.getByText('Complete this security check before continuing.')).toBeInTheDocument();
  });
});
