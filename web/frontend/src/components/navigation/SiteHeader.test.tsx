import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SiteHeader } from './SiteHeader';

describe('SiteHeader', () => {
  it('opens the mobile navigation, moves focus, and closes on Escape', async () => {
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>,
    );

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
