import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from './HomePage';

describe('HomePage', () => {
  it('presents the hero, Teacher, and the primary route into the classroom', () => {
    render(<HomePage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /ask teacher\. see ideas take shape\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Nerdlyy', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText(/Explore Physics, Mathematics, Computer Science and Python through visual explanations/i)).toBeInTheDocument();
    expect(screen.queryByText(/This product overview is available without signing in/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Google APIs are not used to create, alter or distribute AI-generated non-consensual intimate imagery/i)).not.toBeInTheDocument();

    // The hero CTA repeats deeper on the page; every entry point targets /classroom.
    const classroomLinks = screen.getAllByRole('link', { name: /open the classroom/i });
    expect(classroomLinks.length).toBeGreaterThan(0);
    for (const link of classroomLinks) expect(link).toHaveAttribute('href', '/classroom');
    expect(
      screen.getByRole('link', { name: /about teacher/i }),
    ).toHaveAttribute('href', '/about#teacher');
    expect(screen.getByRole('link', { name: /create account/i })).toHaveAttribute('href', '/signup');
  });

  it('keeps detailed privacy and responsible-AI disclosures off the homepage', () => {
    render(<HomePage />);

    expect(screen.queryByRole('heading', { name: /clear about sign-in and ai/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /google sign-in/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/google gemini for learning/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/non-consensual intimate imagery/i)).not.toBeInTheDocument();
  });



  it('does not invent audience statistics', () => {
    render(<HomePage />);

    // Curriculum counts ("12 chapters · 129 lessons") are verifiable product
    // facts and allowed; fabricated audience/social-proof numbers are not.
    expect(screen.queryByText(/\d[\d,.]*\+?\s*(students|learners|members|schools|teachers)\b/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/trusted by/i)).not.toBeInTheDocument();
  });
});
