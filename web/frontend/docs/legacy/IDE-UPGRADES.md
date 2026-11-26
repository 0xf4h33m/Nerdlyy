# Nerdlyy Python IDE upgrade notes

The Computer Science playground now has a VS Code-inspired editor shell while retaining Nerdlyy's existing static-site stack and bundled Pyodide runtime.

## Editor and workspace

- Multi-file tabs, file explorer, closeable tabs, Quick Open (`Ctrl/Cmd+P`) and Command Palette (`Ctrl/Cmd+Shift+P`).
- Split editor pane, clickable code minimap, breadcrumbs and a function/class Outline.
- Python word suggestions show identifiers as a list; `↑`/`↓` chooses a word and `Tab`/`Enter` inserts only that identifier. It does not insert a full line or generated code.
- Nerdlyy Dark, Monokai, Dracula, Nord, GitHub Light and Solarized Dark palettes. Theme selection and editor font size persist in the browser.
- Debounced saves and per-file session recovery snapshots; the active snippet/tab is restored after reload, and `Ctrl/Cmd+S` saves explicitly.
- Run Python, run `# %%` notebook-style cells (including persistent variables and final-expression text output), stdin input, output terminal, trace panel and basic shell-like commands (`help`, `ls`, `cat`, `python`, `pip install`, `clear`).

## Runtime and packages

- Core Pyodide 0.26.2 files and Python standard library remain bundled locally.
- The worker package catalog mirrors the bundled `pyodide-lock.json` (309 package keys). Packages present in the Pyodide catalog load through Pyodide's package manager, including common scientific packages. Other compatible pure-Python packages are installed with `micropip` from PyPI.
- Package wheels missing from the project are fetched from the matching Pyodide 0.26.2 CDN. Those first-time package downloads require internet access; the interpreter itself remains local.
- Reusable environment profiles save package requirement lists in browser storage. The browser runtime has one WebAssembly interpreter, so these profiles are not isolated OS-level `venv` directories. Installed libraries reset if the worker is stopped or times out.
- The Debug panel captures executed source-line events and local-variable snapshots, and lets you jump to the corresponding line. It is a trace debugger, not an interactive debugger with pause/step controls or real breakpoints.

## Known browser limitations

This is not the full desktop VS Code application and does not include its extension host or language server. The editor remains Nerdlyy's lightweight textarea/syntax-highlight overlay rather than Monaco. The integrated terminal implements a safe subset of commands; a browser cannot launch real OS processes, create native virtual environments, or use arbitrary native CPython wheels. Packages requiring native extensions must be present in the Pyodide package catalog to work.

## Subject navigation and startup

- The subject-switch maps include shared pages such as About, achievements, profile and admin, so switching from those pages updates the saved subject without unexpectedly sending the user to a subject home page.
- The shared Python engine begins loading in the background on the playground, lessons and challenge pages. This moves WebAssembly initialization off the first Run/Judge click; a fresh device still needs to load the bundled runtime at least once.
- The Python IDE language indicator is Python-only; the Physics chapter selector is not part of the IDE.

## Validation

The code changes were checked with `node --check` for the modified JavaScript files. The full Node test suite passed (139/139), including `test/ide-upgrades.test.js` static regression checks for the new IDE, package loader, notebook cell persistence, warm-up and subject-switch mappings. Interactive Chromium navigation could not be completed in the build container because its browser policy blocked both localhost and file URLs.


## IDE workspace refresh (v3.3)

- Redesigned the main Python Playground around an activity rail, collapsible/persisted Explorer, compact VS Code-style tabs, clearer workspace sizing, and retained access to all original editor controls. Ctrl/Cmd+B toggles Explorer from the editor; Ctrl/Cmd+J toggles the terminal.
- Restored and refined fullscreen layout so the editor, Explorer, terminal and status bar fit the viewport; the fullscreen label follows native fullscreen changes and Escape.
- Fixed syntax-overlay sizing and foreground contrast so plain code text remains visible while syntax highlighting continues to render.
- All IDE palettes now style the terminal, stdin panel, command line, tabs, activity rail and status bar; added One Dark Pro, Tokyo Night and High Contrast. Challenge IDEs use the same saved palette as the Playground.
- Challenge goals now have explicit “Challenge goal” and “Pass target” labels. The test panel follows the code workspace, each result has space and wrapped output, and the success criteria stay visible while judging.
- Validation: the existing Node test suite passes; the IDE-specific regression checks cover the new controls/layout/theme/goal and test-placement contracts. A rendered interactive browser smoke test was not available in this container, so browser-level appearance still needs testing on the deployed site.

### v3.3 package contents

The v3.3 project archive contains all previous project assets and the incremental workspace/UI updates above. No existing Python execution, package, cell, snippet, terminal, download, debug trace, split view, outline, theme, or keyboard features have been removed.
