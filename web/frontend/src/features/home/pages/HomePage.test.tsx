import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import HomePage from './HomePage';

describe('HomePage', () => {
  it('presents the hero, Teacher, and the primary route into the classroom', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /the moment it clicks, everything opens up./i }),
    ).toBeInTheDocument();

    expect(
      screen.getByAltText(/Teacher, the nerdlyy.tech robotic teacher, standing with arms open/i),
    ).toBeInTheDocument();

    const startLinks = screen.getAllByRole('link', { name: /start learning/i });
    expect(startLinks[0]).toHaveAttribute('href', '/classroom');

    expect(screen.getByRole('heading', { level: 2, name: /three fields. a thousand ways in/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /nerdlyy connect/i })).toHaveAttribute('href', '/connect');
    expect(
      screen.getByRole('heading', { level: 2, name: /a room built for attention/i }),
    ).toBeInTheDocument();
  });

  it('does not invent statistics or student activity', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/\d[\d,.]*\s*(students|learners|lessons)/i)).not.toBeInTheDocument();
  });
});
