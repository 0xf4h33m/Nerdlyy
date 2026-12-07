import { Value } from 'typebox/value';
import type { BoardBlock, BoardOperation, BoardPresentation, BoardStep } from './contracts.js';
import { BoardOperationSchema } from './contracts.js';
import { BoardError } from './errors.js';
import { parseMathExpression, type MathNode } from './math.js';
import { assertBoardJsonData, copyPresentation, validateBoardPresentation } from './validation.js';

export interface BoardSnapshot {
  readonly version: '1';
  readonly presentationId: string;
  readonly stepIndex: number;
  readonly visibleBlockCount: number;
  readonly highlightedBlockId?: string;
  readonly revision: number;
}

export interface BoardEvent {
  readonly version: '1';
  readonly type: 'board.step.changed' | 'board.block.revealed' | 'board.block.highlighted' | 'board.content.updated' | 'board.error';
  readonly presentationId: string;
  readonly stepIndex: number;
  readonly revision: number;
  readonly blockId?: string;
  readonly message?: string;
}

export interface BoardVisualAdapter {
  mount(target: HTMLElement, scene: unknown): void | (() => void);
}

export interface BoardOptions {
  readonly visualAdapters?: Readonly<Record<string, BoardVisualAdapter>>;
}

export class TeachingBoard {
  readonly #host: HTMLElement;
  readonly #root: HTMLElement;
  readonly #document: Document;
  readonly #listeners = new Set<(event: BoardEvent) => void>();
  readonly #visualAdapters: Readonly<Record<string, BoardVisualAdapter>>;
  #visuals = new Map<string, { readonly signature: string; readonly figure: HTMLElement; readonly target: HTMLElement; dispose?: () => void }>();
  readonly #handleClick: (event: MouseEvent) => void;
  #presentation: BoardPresentation;
  #stepIndex = 0;
  #visibleBlockCount = 0;
  #highlightedBlockId: string | undefined;
  #revision = 0;
  #lastRenderSignature = '';
  #destroyed = false;

  constructor(host: HTMLElement, presentationValue: unknown, options: BoardOptions = {}) {
    this.#presentation = copyPresentation(validateBoardPresentation(presentationValue));
    this.#host = host;
    this.#document = host.ownerDocument;
    this.#visualAdapters = options.visualAdapters ?? {};
    this.#root = this.#document.createElement('section');
    this.#root.className = 'nerdlyy-board';
    this.#root.setAttribute('role', 'region');
    this.#root.setAttribute('aria-label', this.#presentation.title);
    this.#handleClick = (event) => this.#onClick(event);
    this.#root.addEventListener('click', this.#handleClick);
    this.#host.append(this.#root);
    this.#resetRevealCount();
    this.#render();
  }

  get element(): HTMLElement { return this.#root; }

  get snapshot(): BoardSnapshot {
    return Object.freeze({
      version: '1', presentationId: this.#presentation.id, stepIndex: this.#stepIndex,
      visibleBlockCount: this.#visibleBlockCount,
      ...(this.#highlightedBlockId === undefined ? {} : { highlightedBlockId: this.#highlightedBlockId }),
      revision: this.#revision,
    });
  }

  subscribe(listener: (event: BoardEvent) => void): () => void {
    this.#assertActive();
    if (typeof listener !== 'function') throw new TypeError('Board listener must be a function.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  dispatch(operation: BoardOperation): BoardSnapshot {
    this.#assertActive();
    assertBoardJsonData(operation);
    if (!Value.Check(BoardOperationSchema, operation)) throw new BoardError('INVALID_OPERATION', 'Board operation does not match contract v1.');
    switch (operation.type) {
      case 'next-step': this.nextStep(); break;
      case 'previous-step': this.previousStep(); break;
      case 'go-to-step': this.goToStep(operation.index); break;
      case 'reveal-next': this.revealNext(); break;
      case 'reveal-all': this.revealAll(); break;
      case 'highlight': this.highlight(operation.blockId); break;
      case 'clear-highlight': this.clearHighlight(); break;
      default: throw new BoardError('INVALID_OPERATION', 'Unknown board operation.');
    }
    return this.snapshot;
  }

  setPresentation(value: unknown): void {
    this.#assertActive();
    this.#presentation = copyPresentation(validateBoardPresentation(value));
    this.#stepIndex = 0;
    this.#highlightedBlockId = undefined;
    this.#resetRevealCount();
    this.#commit('board.content.updated');
  }

  updateBlock(stepId: string, blockId: string, nextBlock: BoardBlock): void {
    this.#assertActive();
    assertBoardJsonData(nextBlock);
    if (nextBlock.id !== blockId) throw new BoardError('INVALID_OPERATION', 'An in-place board block update must preserve its ID.');
    const stepIndex = this.#presentation.steps.findIndex((step) => step.id === stepId);
    if (stepIndex < 0) throw new BoardError('INVALID_OPERATION', 'Board step does not exist.');
    const step = this.#presentation.steps[stepIndex]!;
    if (!step.blocks.some((block) => block.id === blockId)) throw new BoardError('INVALID_OPERATION', 'Board block does not exist.');
    const steps: BoardStep[] = this.#presentation.steps.map((current, index) => index === stepIndex
      ? { ...current, blocks: current.blocks.map((block) => block.id === blockId ? nextBlock : block) }
      : current);
    const updated = { ...this.#presentation, steps };
    this.#presentation = copyPresentation(validateBoardPresentation(updated));
    this.#commit('board.content.updated', blockId);
  }

  appendBlock(stepId: string, block: BoardBlock): void {
    this.#assertActive();
    assertBoardJsonData(block);
    const stepIndex = this.#presentation.steps.findIndex((step) => step.id === stepId);
    if (stepIndex < 0) throw new BoardError('INVALID_OPERATION', 'Board step does not exist.');
    const steps = this.#presentation.steps.map((step, index) => index === stepIndex
      ? { ...step, blocks: [...step.blocks, block] }
      : step);
    this.#presentation = copyPresentation(validateBoardPresentation({ ...this.#presentation, steps }));
    if (stepIndex === this.#stepIndex && this.#presentation.revealMode !== 'incremental') this.#visibleBlockCount += 1;
    this.#commit('board.content.updated', block.id);
  }

  nextStep(): void { this.goToStep(this.#stepIndex + 1); }
  previousStep(): void { this.goToStep(this.#stepIndex - 1); }

  goToStep(index: number): void {
    this.#assertActive();
    if (!Number.isInteger(index) || index < 0 || index >= this.#presentation.steps.length) {
      throw new BoardError('INVALID_OPERATION', 'Board step index is outside this presentation.');
    }
    if (index === this.#stepIndex) return;
    this.#stepIndex = index;
    this.#highlightedBlockId = undefined;
    this.#resetRevealCount();
    this.#commit('board.step.changed');
  }

  revealNext(): void {
    this.#assertActive();
    const count = this.#currentStep().blocks.length;
    if (this.#visibleBlockCount >= count) return;
    this.#visibleBlockCount += 1;
    const blockId = this.#currentStep().blocks[this.#visibleBlockCount - 1]?.id;
    this.#commit('board.block.revealed', blockId);
  }

  revealAll(): void {
    this.#assertActive();
    this.#visibleBlockCount = this.#currentStep().blocks.length;
    this.#commit('board.content.updated');
  }

  highlight(blockId: string): void {
    this.#assertActive();
    if (!this.#currentStep().blocks.some((block) => block.id === blockId)) {
      throw new BoardError('INVALID_OPERATION', 'Highlighted block must belong to the current board step.');
    }
    this.#highlightedBlockId = blockId;
    this.#commit('board.block.highlighted', blockId);
  }

  clearHighlight(): void {
    this.#assertActive();
    if (this.#highlightedBlockId === undefined) return;
    this.#highlightedBlockId = undefined;
    this.#commit('board.block.highlighted');
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#root.removeEventListener('click', this.#handleClick);
    for (const visual of this.#visuals.values()) this.#disposeVisual(visual);
    this.#visuals.clear();
    this.#listeners.clear();
    this.#root.remove();
  }

  #onClick(event: MouseEvent): void {
    const target = event.target as (Element & { closest?: Element['closest'] }) | null;
    if (!target || typeof target.closest !== 'function') return;
    const button = target.closest<HTMLButtonElement>('button[data-board-action]');
    if (!button || !this.#root.contains(button)) return;
    const action = button.dataset.boardAction;
    try {
      if (action === 'previous') this.previousStep();
      else if (action === 'next') this.nextStep();
      else if (action === 'reveal') this.revealNext();
    } catch (error) {
      this.#emit('board.error', undefined, error instanceof Error ? error.message : 'Board operation failed.');
    }
  }

  #render(): void {
    // Signature of everything the full DOM build depends on EXCEPT the block
    // highlight: a highlight-only commit (the most frequent operation) used to
    // run the whole replaceChildren rebuild, destroying the learner's text
    // selection and scroll position mid-lesson.
    const step = this.#currentStep();
    const signature = JSON.stringify([
      this.#stepIndex, this.#visibleBlockCount, this.#presentation.title,
      this.#presentation.subtitle, this.#presentation.theme, step,
    ]);
    if (signature === this.#lastRenderSignature && this.#root.childElementCount > 0) {
      this.#syncHighlightInPlace();
      return;
    }
    this.#lastRenderSignature = signature;
    const fragment = this.#document.createDocumentFragment();
    const visuals: Array<{ readonly block: Extract<BoardBlock, { type: 'visual' }>; readonly target: HTMLElement }> = [];
    const header = this.#document.createElement('header');
    header.className = 'nerdlyy-board__header';
    const title = this.#document.createElement('h1');
    title.className = 'nerdlyy-board__title';
    title.textContent = this.#presentation.title;
    header.append(title);
    if (this.#presentation.subtitle) {
      const subtitle = this.#document.createElement('p');
      subtitle.className = 'nerdlyy-board__subtitle';
      subtitle.textContent = this.#presentation.subtitle;
      header.append(subtitle);
    }
    fragment.append(header);

    const progress = this.#document.createElement('p');
    progress.className = 'nerdlyy-board__progress';
    progress.setAttribute('aria-live', 'polite');
    progress.textContent = `Step ${this.#stepIndex + 1} of ${this.#presentation.steps.length}`;
    fragment.append(progress);
    if (step.title) {
      const stepTitle = this.#document.createElement('h2');
      stepTitle.className = 'nerdlyy-board__step-title';
      stepTitle.textContent = step.title;
      fragment.append(stepTitle);
    }

    const content = this.#document.createElement('div');
    content.className = 'nerdlyy-board__content';
    const visibleBlocks = step.blocks.slice(0, this.#visibleBlockCount);
    content.dataset.layout = step.layout ?? 'stack';
    if (step.layout === 'split' || step.layout === 'visual-focus') {
      const main = this.#document.createElement('div'); main.className = 'nerdlyy-board__main';
      const aside = this.#document.createElement('div'); aside.className = 'nerdlyy-board__aside';
      for (const block of visibleBlocks) {
        const element = this.#renderBlock(block, visuals);
        (block.type === 'visual' ? aside : main).append(element);
      }
      content.append(main, aside);
    } else {
      for (const block of visibleBlocks) content.append(this.#renderBlock(block, visuals));
    }
    fragment.append(content);
    fragment.append(this.#renderNavigation(step));

    const nextVisuals = new Map<string, { readonly signature: string; readonly figure: HTMLElement; readonly target: HTMLElement; dispose?: () => void }>();
    const pendingMounts: Array<{ readonly block: Extract<BoardBlock, { type: 'visual' }>; readonly target: HTMLElement; readonly entry: { readonly signature: string; readonly figure: HTMLElement; readonly target: HTMLElement; dispose?: () => void } }> = [];
    for (const { block, target } of visuals) {
      const figure = target.parentElement!;
      const signature = JSON.stringify(block);
      const existing = this.#visuals.get(block.id);
      if (existing?.signature === signature) {
        // A cached figure is reused, so the freshly rendered highlight must be transferred to it.
        existing.figure.classList.toggle('nerdlyy-board__highlighted', this.#highlightedBlockId === block.id);
        if (this.#highlightedBlockId === block.id) existing.figure.setAttribute('aria-current', 'true');
        else existing.figure.removeAttribute('aria-current');
        figure.replaceWith(existing.figure);
        nextVisuals.set(block.id, existing);
      } else {
        if (existing) this.#disposeVisual(existing);
        const entry = { signature, figure, target };
        nextVisuals.set(block.id, entry);
        pendingMounts.push({ block, target, entry });
      }
    }
    this.#root.replaceChildren(fragment);
    this.#root.setAttribute('aria-label', `${this.#presentation.title}, step ${this.#stepIndex + 1} of ${this.#presentation.steps.length}`);
    this.#applyTheme();
    for (const [blockId, oldVisual] of this.#visuals) if (!nextVisuals.has(blockId)) this.#disposeVisual(oldVisual);
    this.#visuals = nextVisuals;
    for (const pending of pendingMounts) {
      const dispose = this.#mountVisual(pending.block, pending.target);
      if (dispose) pending.entry.dispose = dispose;
    }
  }

  /** Refreshes only the highlight/aria state on the existing DOM: no rebuild,
      so selection, scroll position and focus survive highlight changes. */
  #syncHighlightInPlace(): void {
    this.#root.querySelectorAll<HTMLElement>('[data-board-block]').forEach((element) => {
      const id = element.dataset.boardBlock ?? '';
      const highlighted = this.#highlightedBlockId === id;
      element.classList.toggle('nerdlyy-board__highlighted', highlighted);
      if (highlighted) element.setAttribute('aria-current', 'true');
      else element.removeAttribute('aria-current');
    });
    this.#applyTheme();
  }

  #renderBlock(
    block: BoardBlock,
    visuals: Array<{ readonly block: Extract<BoardBlock, { type: 'visual' }>; readonly target: HTMLElement }>,
  ): HTMLElement {
    let element: HTMLElement;
    switch (block.type) {
      case 'heading': {
        const headingTag = `h${Math.min(6, block.level + 1)}` as keyof HTMLElementTagNameMap;
        element = this.#document.createElement(headingTag);
        element.textContent = block.text;
        break;
      }
      case 'paragraph':
        element = this.#document.createElement('p'); element.textContent = block.text; break;
      case 'math':
        element = this.#renderMath(block); break;
      case 'list': {
        const list = this.#document.createElement(block.ordered ? 'ol' : 'ul');
        for (const item of block.items) { const li = this.#document.createElement('li'); li.textContent = item; list.append(li); }
        element = list; break;
      }
      case 'table': {
        const table = this.#document.createElement('table');
        const caption = this.#document.createElement('caption'); caption.className = 'nerdlyy-board__sr-only'; caption.textContent = 'Lesson data'; table.append(caption);
        const thead = this.#document.createElement('thead'); const headerRow = this.#document.createElement('tr');
        for (const column of block.columns) { const th = this.#document.createElement('th'); th.scope = 'col'; th.textContent = column; headerRow.append(th); }
        thead.append(headerRow); table.append(thead);
        const tbody = this.#document.createElement('tbody');
        for (const row of block.rows) {
          const tr = this.#document.createElement('tr');
          for (let column = 0; column < block.columns.length; column += 1) { const td = this.#document.createElement('td'); td.textContent = row[column] ?? ''; tr.append(td); }
          tbody.append(tr);
        }
        table.append(tbody); element = table; break;
      }
      case 'code': {
        const pre = this.#document.createElement('pre'); const code = this.#document.createElement('code');
        code.textContent = block.code;
        if (block.language) code.dataset.language = block.language;
        pre.append(code); element = pre; break;
      }
      case 'question': {
        element = this.#document.createElement('aside'); element.className = 'nerdlyy-board__question';
        element.setAttribute('role', 'note'); element.textContent = block.text; break;
      }
      case 'visual':
        element = this.#renderVisual(block, visuals); break;
    }
    element.dataset.boardBlock = block.id;
    if (this.#highlightedBlockId === block.id) {
      element.classList.add('nerdlyy-board__highlighted');
      element.setAttribute('aria-current', 'true');
    }
    return element;
  }

  #renderMath(block: Extract<BoardBlock, { type: 'math' }>): HTMLElement {
    const wrapper = this.#document.createElement(block.display ? 'div' : 'span');
    wrapper.className = `nerdlyy-board__math${block.display ? ' nerdlyy-board__math--display' : ''}`;
    wrapper.setAttribute('aria-label', block.expression);
    try {
      wrapper.append(this.#mathDom(parseMathExpression(block.expression), block.display));
    } catch {
      const fallback = this.#document.createElement('code');
      fallback.className = 'nerdlyy-board__math-fallback';
      fallback.textContent = block.expression;
      wrapper.append(fallback);
      this.#emit('board.error', block.id, 'This expression uses notation outside the supported MathML subset.');
    }
    return wrapper;
  }

  #mathDom(nodes: readonly MathNode[], display: boolean): MathMLElement {
    const math = this.#document.createElementNS('http://www.w3.org/1998/Math/MathML', 'math');
    math.setAttribute('aria-label', 'mathematical expression');
    if (display) math.setAttribute('display', 'block');
    const row = this.#document.createElementNS(math.namespaceURI, 'mrow');
    for (const node of nodes) row.append(this.#mathNode(node));
    math.append(row);
    return math;
  }

  #mathNode(node: MathNode): MathMLElement {
    const element = this.#document.createElementNS('http://www.w3.org/1998/Math/MathML', node.tag);
    if (node.text !== undefined) element.textContent = node.text;
    for (const child of node.children ?? []) element.append(this.#mathNode(child));
    return element;
  }

  #renderVisual(
    block: Extract<BoardBlock, { type: 'visual' }>,
    visuals: Array<{ readonly block: Extract<BoardBlock, { type: 'visual' }>; readonly target: HTMLElement }>,
  ): HTMLElement {
    const figure = this.#document.createElement('figure');
    figure.className = 'nerdlyy-board__visual';
    const target = this.#document.createElement('div');
    target.className = 'nerdlyy-board__visual-content';
    target.setAttribute('role', 'img'); target.setAttribute('aria-label', block.alt);
    figure.append(target);
    const caption = this.#document.createElement('figcaption'); caption.textContent = block.alt; figure.append(caption);
    visuals.push({ block, target });
    return figure;
  }

  #mountVisual(block: Extract<BoardBlock, { type: 'visual' }>, target: HTMLElement): (() => void) | undefined {
    const adapter = this.#visualAdapters[block.renderer];
    if (!adapter) {
      const message = this.#document.createElement('p');
      message.className = 'nerdlyy-board__visual-status'; message.textContent = 'Visual content is unavailable in this board configuration.';
      target.append(message);
      return undefined;
    } else {
      try {
        return adapter.mount(target, block.scene) ?? undefined;
      } catch {
        const message = this.#document.createElement('p');
        message.className = 'nerdlyy-board__visual-status'; message.textContent = 'Visual content could not be displayed.';
        target.replaceChildren(message);
        this.#emit('board.error', block.id, 'The visual adapter failed to mount content.');
        return undefined;
      }
    }
  }

  #renderNavigation(step: BoardStep): HTMLElement {
    const nav = this.#document.createElement('nav');
    nav.className = 'nerdlyy-board__navigation'; nav.setAttribute('aria-label', 'Lesson steps');
    const previous = this.#button('Previous step', 'previous'); previous.disabled = this.#stepIndex === 0; nav.append(previous);
    if (this.#visibleBlockCount < step.blocks.length) nav.append(this.#button('Reveal next item', 'reveal'));
    const next = this.#button('Next step', 'next'); next.disabled = this.#stepIndex >= this.#presentation.steps.length - 1; nav.append(next);
    return nav;
  }

  #button(label: string, action: string): HTMLButtonElement {
    const button = this.#document.createElement('button');
    button.type = 'button'; button.textContent = label; button.dataset.boardAction = action;
    return button;
  }

  #applyTheme(): void {
    const theme = this.#presentation.theme;
    this.#root.style.setProperty('--board-bg', theme?.background ?? '#f7f9fc');
    this.#root.style.setProperty('--board-fg', theme?.foreground ?? '#172033');
    this.#root.style.setProperty('--board-accent', theme?.accent ?? '#3c70c9');
    this.#root.style.setProperty('--board-scale', String(theme?.fontScale ?? 1));
    this.#root.dataset.density = theme?.density ?? 'comfortable';
  }

  #currentStep(): BoardStep { return this.#presentation.steps[this.#stepIndex]!; }

  #resetRevealCount(): void {
    this.#visibleBlockCount = this.#presentation.revealMode === 'incremental' ? 0 : this.#currentStep().blocks.length;
  }

  #commit(type: BoardEvent['type'], blockId?: string, message?: string): void {
    this.#revision += 1;
    this.#render();
    this.#emit(type, blockId, message);
  }

  #emit(type: BoardEvent['type'], blockId?: string, message?: string): void {
    const event: BoardEvent = {
      version: '1', type, presentationId: this.#presentation.id, stepIndex: this.#stepIndex, revision: this.#revision,
      ...(blockId === undefined ? {} : { blockId }), ...(message === undefined ? {} : { message }),
    };
    for (const listener of this.#listeners) { try { listener(event); } catch { /* Listener errors do not disrupt presentation. */ } }
  }

  #disposeVisual(visual: { readonly figure: HTMLElement; readonly dispose?: () => void }): void {
    try { visual.dispose?.(); } catch { /* Adapter cleanup is best-effort and isolated. */ }
    visual.figure.remove();
  }

  #assertActive(): void { if (this.#destroyed) throw new BoardError('DESTROYED', 'Board has been destroyed.'); }
}
