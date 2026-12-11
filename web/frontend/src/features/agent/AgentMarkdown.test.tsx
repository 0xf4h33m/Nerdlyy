import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AgentMarkdown } from './AgentMarkdown';

describe('Agent Markdown rendering', () => {
  it('renders headings, paragraphs, emphasis and lists as formatted content', () => {
    const content = [
      '### 1. Quantization',
      '',
      'In the quantum world, energy comes in discrete packets called **quanta**.',
      '',
      '### 2. Wave-Particle Duality',
      '',
      'Light and matter behave like **both waves and particles**.',
      '',
      '* **Particles:** They carry energy in localized bursts.',
      '* **Waves:** They spread out, interfere, and diffract.',
    ].join('\n');
    render(<AgentMarkdown content={content} />);

    expect(screen.getByRole('heading', { level: 3, name: '1. Quantization' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '2. Wave-Particle Duality' })).toBeInTheDocument();
    expect(screen.getByText('quanta', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('both waves and particles', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Particles:', { selector: 'strong' })).toBeInTheDocument();
  });

  it('keeps untrusted raw HTML as text rather than injecting elements', () => {
    const { container } = render(<AgentMarkdown content={'<script>alert(1)</script> **safe text**'} />);
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>alert(1)</script>', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('safe text', { selector: 'strong' })).toBeInTheDocument();
  });

  it('renders fenced code with syntax colors, a working copy control, and safe links', async () => {
    const content = [
      'Use `print()` in Python.',
      '',
      '```python',
      'for i in range(3):',
      '    print(i)',
      '```',
      '',
      '[Open Nerdlyy](https://www.nerdlyy.tech/)',
    ].join('\n');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const { container } = render(<AgentMarkdown content={content} />);

    expect(screen.getByRole('link', { name: 'Open Nerdlyy' })).toHaveAttribute('href', 'https://www.nerdlyy.tech/');
    expect(screen.getByText('print()', { selector: 'code' })).toBeInTheDocument();
    expect(container.querySelector('[class*="codeKeyword"]')).toBeInTheDocument();
    expect(container.querySelector('[class*="codeFunction"]')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith('for i in range(3):\n    print(i)');
  });
});
