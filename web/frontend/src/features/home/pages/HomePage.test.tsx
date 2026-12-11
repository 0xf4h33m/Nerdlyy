import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from './HomePage';

describe('HomePage', () => {
  it('presents the hero, Teacher, and the primary route into the classroom', () => {
    render(<HomePage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /ask a question\. teacher draws the answer\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Nerdlyy', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText(/Nerdlyy is an interactive learning platform for Physics, Mathematics, Computer Science and Python/i)).toBeInTheDocument();
    expect(screen.getByText(/This product overview is available without signing in/i)).toBeInTheDocument();
    expect(screen.getByText(/Google APIs are not used to create, alter or distribute AI-generated non-consensual intimate imagery \(NCII\)/i)).toBeInTheDocument();

    // The hero CTA repeats deeper on the page; every entry point targets /classroom.
    const classroomLinks = screen.getAllByRole('link', { name: /open the classroom/i });
    expect(classroomLinks.length).toBeGreaterThan(0);
    for (const link of classroomLinks) expect(link).toHaveAttribute('href', '/classroom');
    expect(
      screen.getByRole('link', { name: /about teacher/i }),
    ).toHaveAttribute('href', '/about#teacher');
  });

  it('explains Google data use, AI safety, and links the public policies', () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { name: /clear about sign-in and ai/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /google sign-in/i })).toBeInTheDocument();
    expect(screen.getByText(/do not use google apis to create, alter or distribute ai-generated non-consensual intimate imagery/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /read the privacy policy/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /read the terms of service/i })).toHaveAttribute('href', '/terms');
  });



  it('does not invent audience statistics', () => {
    render(<HomePage />);

    // Curriculum counts ("12 chapters · 129 lessons") are verifiable product
    // facts and allowed; fabricated audience/social-proof numbers are not.
    expect(screen.queryByText(/\d[\d,.]*\+?\s*(students|learners|members|schools|teachers)\b/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/trusted by/i)).not.toBeInTheDocument();
  });
});
