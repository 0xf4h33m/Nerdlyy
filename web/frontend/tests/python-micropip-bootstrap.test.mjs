import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../public/python/js/cs/pyworker.js', import.meta.url), 'utf8');

test('micropip is warmed before the sandbox safety shim is installed', () => {
  const pyodideLoad = source.indexOf('loadPyodide({ indexURL: INDEX_URL })');
  const micropipLoad = source.indexOf("pyodide.loadPackage('micropip')", pyodideLoad);
  const micropipImport = source.indexOf("pyodide.runPython('import micropip')", micropipLoad);
  const safetyShim = source.indexOf('pyodide.runPython(SAFETY_SHIM)', pyodideLoad);
  assert.ok(pyodideLoad >= 0, 'Pyodide boot should exist');
  assert.ok(micropipLoad > pyodideLoad, 'micropip package must load during boot');
  assert.ok(micropipImport > micropipLoad, 'micropip must be imported while unrestricted');
  assert.ok(safetyShim > micropipImport, 'the safety shim must run only after the warm-up');
});

test('third-party pure-Python package installs use the warmed micropip module', () => {
  const installOne = source.indexOf('function installOne(spec, sink)');
  const nextFunction = source.indexOf('function ensureHttpPatch()', installOne);
  const implementation = source.slice(installOne, nextFunction);
  assert.match(implementation, /pyodide\.loadPackage\('micropip'\)\.then\(function\s*\(\)\s*\{/u);
  assert.match(implementation, /import micropip as _mp/u);
  assert.match(implementation, /_mp\.install\(/u);
});
