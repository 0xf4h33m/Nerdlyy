import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SignInPage from './SignInPage';

describe('SignInPage', () => {
  it('validates fields and never claims an account was created', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <SignInPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email'), 'student@example.com');
    await user.type(screen.getByLabelText('Password'), 'longenough');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(screen.getByRole('status')).toHaveTextContent(/no account was created/i);
    expect(screen.queryByText(/welcome/i)).not.toBeInTheDocument();
  });
});
