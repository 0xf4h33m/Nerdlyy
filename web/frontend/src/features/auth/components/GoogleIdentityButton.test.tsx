import { act, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleIdentityButton } from './GoogleIdentityButton';

describe('GoogleIdentityButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the official GIS button and forwards the credential with its raw nonce', async () => {
    const initialize = vi.fn();
    const renderButton = vi.fn();
    const onCredential = vi.fn(async () => undefined);
    const onError = vi.fn();
    const digest = new Uint8Array(32).fill(0xab).buffer;

    vi.stubGlobal('google', {
      accounts: { id: { initialize, renderButton } },
    });
    vi.stubGlobal('crypto', {
      getRandomValues: vi.fn((bytes: Uint8Array) => {
        bytes.forEach((_, index) => { bytes[index] = index + 1; });
        return bytes;
      }),
      subtle: { digest: vi.fn(async () => digest) },
    });

    render(
      <GoogleIdentityButton
        clientId="test-client-id.apps.googleusercontent.com"
        disabled={false}
        onCredential={onCredential}
        onError={onError}
      />,
    );

    await waitFor(() => expect(renderButton).toHaveBeenCalledOnce());
    const configuration = initialize.mock.calls[0][0];
    const expectedRawNonce = Array.from(
      { length: 32 },
      (_, index) => (index + 1).toString(16).padStart(2, '0'),
    ).join('');

    expect(configuration.client_id).toBe('test-client-id.apps.googleusercontent.com');
    expect(configuration.nonce).toBe('ab'.repeat(32));
    expect(configuration.ux_mode).toBe('popup');
    expect(renderButton.mock.calls[0][1].width).toBeGreaterThanOrEqual(120);
    expect(renderButton.mock.calls[0][1].theme).toBe('outline');

    configuration.callback({ credential: 'google-signed-id-token' });

    await waitFor(() => {
      expect(onCredential).toHaveBeenCalledWith('google-signed-id-token', expectedRawNonce);
    });
    expect(onError).not.toHaveBeenCalled();
  });


  it('switches the official Google button theme with Nerdlyy appearance changes', async () => {
    const renderButton = vi.fn();
    vi.stubGlobal('google', { accounts: { id: { initialize: vi.fn(), renderButton } } });
    vi.stubGlobal('crypto', {
      getRandomValues: vi.fn((bytes: Uint8Array) => bytes.fill(7)),
      subtle: { digest: vi.fn(async () => new Uint8Array(32).buffer) },
    });
    document.documentElement.dataset.theme = 'light';

    render(
      <GoogleIdentityButton
        clientId="test-client-id.apps.googleusercontent.com"
        disabled={false}
        onCredential={vi.fn(async () => undefined)}
        onError={vi.fn()}
      />,
    );

    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1));
    expect(renderButton.mock.calls[0][1].theme).toBe('outline');

    await act(async () => {
      document.documentElement.dataset.theme = 'dark';
    });
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(2));
    expect(renderButton.mock.calls[1][1].theme).toBe('outline_dark');

    await act(async () => {
      document.documentElement.dataset.theme = 'light';
    });
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(3));
    expect(renderButton.mock.calls[2][1].theme).toBe('outline');
    delete document.documentElement.dataset.theme;
  });

  it('keeps the official button present but inert while sign-in is disabled', async () => {
    const initialize = vi.fn();
    const renderButton = vi.fn();
    vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });

    const { container } = render(
      <GoogleIdentityButton
        clientId="test-client-id.apps.googleusercontent.com"
        disabled
        onCredential={vi.fn(async () => undefined)}
        onError={vi.fn()}
      />,
    );

    await waitFor(() => expect(renderButton).toHaveBeenCalledOnce());
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute('aria-disabled', 'true');
    expect(wrapper).toHaveAttribute('inert');
    expect(initialize).toHaveBeenCalledOnce();
  });
});
