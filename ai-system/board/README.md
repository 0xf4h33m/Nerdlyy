# Nerdlyy Digital Board

`@nerdlyy/board` is an independent browser presentation surface for validated lesson content. It renders text, headings, MathML, lists, tables, code as inert text, questions, and visual regions. It does not make teaching decisions, call an LLM, or build visual scenes.

The `TeachingBoard` API owns step navigation, incremental reveal, append/update operations, highlighting, presentation snapshots, and versioned events. Structured BrainResponse v2/v3 text blocks map through `presentationFromBrainResponse()`. BrainResponse v3 visual-protocol v1 scenes are validated and mapped to visual blocks. Renderer scene specifications also enter through host-provided visual blocks and a host registered `nerdlyy-renderer-v1` mount adapter; the board does not import Renderer or execute scene data.

The package has no React dependency. Import its stylesheet separately:

```ts
import { TeachingBoard, presentationFromBrainResponse } from '@nerdlyy/board';
import '@nerdlyy/board/styles.css';

const content = presentationFromBrainResponse(brainResponse, {
  id: 'turn-123', title: 'Projectile motion', layout: 'split',
});
const board = new TeachingBoard(element, content, { visualAdapters });
```

Math expressions use a deliberately bounded TeX-like subset and native MathML. Unsupported commands show their escaped source as plain text and emit a board error event. Content never enters `innerHTML`; code blocks, labels, and learner-facing text are assigned as text nodes. Board input accepts JSON data only and enforces size, step, and block limits.

Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run example`, and `npm run pack:check` here. Browser behavior must be verified in Chromium/Firefox and on the consuming app before claiming platform integration.
