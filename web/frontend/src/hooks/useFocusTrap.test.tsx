import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFocusTrap } from './useFocusTrap';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Dialog({ active }: { active: boolean }) {
  const ref = useFocusTrap<HTMLDivElement>(active);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Test dialog">
      <button type="button">First control</button>
      <button type="button">Last control</button>
    </div>
  );
}

describe('useFocusTrap', () => {
  it('moves focus inside, wraps Tab in both directions, and restores the opener', () => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue({ length: 1 } as DOMRectList);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    render(<button type="button">Open dialog</button>);
    const opener = screen.getByRole('button', { name: 'Open dialog' });
    act(() => opener.focus());

    const view = render(<Dialog active />);
    const first = screen.getByRole('button', { name: 'First control' });
    const last = screen.getByRole('button', { name: 'Last control' });

    expect(first).toHaveFocus();
    act(() => last.focus());
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    view.rerender(<Dialog active={false} />);
    expect(opener).toHaveFocus();
  });
});
