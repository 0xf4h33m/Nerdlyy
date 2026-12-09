import { fireEvent, render, screen, within } from '@testing-library/react';
import { vi, describe, expect, it } from 'vitest';
import { PhysicsLessonPage } from './PhysicsLessonPage';

const progressMocks = vi.hoisted(() => ({
  recordQuizAttempt: vi.fn(),
  setTopicStudied: vi.fn(),
}));

vi.mock('../../progress/studyProgress', () => progressMocks);

vi.mock('../../progress/verifiedLearning', () => ({
  completeVerifiedLesson: vi.fn(),
  loadVerifiedLearningSummary: vi.fn(async () => null),
}));

vi.mock('../../focus/FocusQuickAdd', () => ({
  FocusQuickAdd: () => null,
}));

describe('PhysicsLessonPage quiz progress', () => {
  it('renders scientific-notation markup as real inline maths in the FAQ summary', async () => {
    render(<PhysicsLessonPage topicId="scientific-notation" />);

    const summary = await screen.findByText(/My calculator shows 3.2E7/);
    const sup = summary.querySelector('sup');

    expect(summary.textContent).toContain('×10');
    expect(summary.textContent).not.toContain('&times;');
    expect(sup).not.toBeNull();
    expect(sup?.textContent).toBe('7');
  });

  it('marks a lesson studied immediately after its quiz result is submitted', () => {
    progressMocks.recordQuizAttempt.mockClear();
    progressMocks.setTopicStudied.mockClear();
    render(<PhysicsLessonPage topicId="scalars-vectors" />);

    const answers = [
      ['A boat heads east', '5 m/s'],
      ['Which of these is NOT a vector', 'Temperature'],
      ['You add a vector of magnitude 3', 'exactly 5'],
    ];

    for (const [questionPrefix, correctAnswer] of answers) {
      const heading = screen.getByRole('heading', { name: new RegExp(questionPrefix, 'u') });
      const card = heading.closest('article');
      expect(card).not.toBeNull();
      const answer = within(card as HTMLElement).getByText(correctAnswer, { exact: true });
      fireEvent.click(answer.closest('button') as HTMLButtonElement);
    }

    fireEvent.click(screen.getByRole('button', { name: 'Submit quiz result' }));
    expect(progressMocks.recordQuizAttempt).toHaveBeenCalledWith('physics-scalars-vectors', 3, 3);
    expect(progressMocks.setTopicStudied).toHaveBeenCalledWith('physics', 'scalars-vectors', true);
  });
});
