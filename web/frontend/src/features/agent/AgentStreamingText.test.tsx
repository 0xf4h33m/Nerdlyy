import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AgentStreamingText } from './NerdlyyAgent';

describe('Nerdlyy Agent live text reveal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('continues revealing the final answer after network streaming has completed', () => {
    const frames: Array<{ id: number; callback: FrameRequestCallback }> = [];
    let nextFrameId = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      const id = ++nextFrameId;
      frames.push({ id, callback });
      return id;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      const index = frames.findIndex((frame) => frame.id === id);
      if (index >= 0) frames.splice(index, 1);
    });

    const answer = 'Nerdlyy reveals each character smoothly after the response arrives. '.repeat(5).trimEnd();
    const { container } = render(<AgentStreamingText content={answer} streaming />);
    const rendered = () => container.querySelector('[class*="streamingText"]')?.textContent ?? '';

    // The final answer is already available, but the UI must not dump it all at once.
    expect(rendered()).not.toBe(answer);
    const caret = container.querySelector('[class*="streamingCaret"]');
    expect(caret).toBeTruthy();
    expect(caret?.parentElement?.tagName).toBe('P');
    expect(container.querySelector('[class*="markdownStreaming"]')).toBeTruthy();

    let timestamp = 0;
    for (let frameNumber = 0; frameNumber < 420 && rendered() !== answer; frameNumber += 1) {
      const frame = frames.shift();
      if (!frame) break;
      timestamp += 16;
      act(() => frame.callback(timestamp));
    }

    expect(rendered()).toBe(answer);
    expect(container.querySelector('[class*="streamingCaret"]')).toBeNull();
  });
});
