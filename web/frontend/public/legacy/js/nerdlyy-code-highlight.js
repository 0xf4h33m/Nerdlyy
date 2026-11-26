/* Nerdlyy local syntax highlighting — zero dependencies, no network requests. */
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var PYTHON_KEYWORDS = new Set(('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case').split(' '));
  var PYTHON_BUILTINS = new Set(('abs all any ascii bin bool bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval filter float format frozenset getattr hasattr hash help hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property range repr reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip').split(' '));
  var JS_KEYWORDS = new Set(('as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield').split(' '));
  var OTHER_KEYWORDS = new Set(('abstract boolean byte char double enum final float implements int interface long native package private protected public short synchronized throws transient volatile auto bool const constexpr extern inline restrict signed sizeof static struct typedef union unsigned using virtual namespace public private protected override readonly string var dynamic func defer go chan select fallthrough range').split(' '));
  var CONSTANTS = new Set(('True False None null undefined NaN Infinity true false NULL TRUE FALSE').split(' '));

  function escapeHtml(value) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function getLanguage(code) {
    var declared = code.getAttribute('data-language') || (code.parentElement && code.parentElement.getAttribute('data-language')) || '';
    var classes = (code.className || '') + ' ' + declared;
    var match = classes.match(/(?:language|lang)[-_: ]([a-z0-9+#-]+)/i);
    var language = (declared || (match ? match[1] : '')).toLowerCase();
    if (language === 'py') return 'python';
    if (language === 'js' || language === 'mjs') return 'javascript';
    if (language === 'ts') return 'typescript';
    if (language === 'c++') return 'cpp';
    return language;
  }

  function getTokenRegex(language) {
    var comment = language === 'python' ? '#[^\n]*' : '(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/)';
    var strings = language === 'python'
      ? '(?:"""[\s\S]*?"""|\'\'\'[\s\S]*?\'\'\'|"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')'
      : '(?:`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')';
    return new RegExp(comment + '|' + strings + '|\\b0[xX][0-9a-fA-F]+\\b|\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b|[A-Za-z_$][\\w$]*|[+*%=!<>|&^~?:\\/-]+|[()[\]{}.,;]', 'g');
  }

  function tokenClass(token, language, previousWord) {
    if ((language === 'python' && token.charAt(0) === '#') || (language !== 'python' && (token.indexOf('//') === 0 || token.indexOf('/*') === 0))) return 'comment';
    if (/^(?:"|'|`)/.test(token)) return 'string';
    if (/^(?:0[xX][0-9a-fA-F]+|\d)/.test(token)) return 'number';
    if (/^[+*%=!<>|&^~?:\/-]+$/.test(token)) return 'operator';
    if (/^[A-Za-z_$][\w$]*$/.test(token)) {
      if (CONSTANTS.has(token)) return 'constant';
      if (language === 'python' && PYTHON_KEYWORDS.has(token)) return 'keyword';
      if ((language === 'javascript' || language === 'typescript') && JS_KEYWORDS.has(token)) return 'keyword';
      if (OTHER_KEYWORDS.has(token) && language !== 'python') return 'keyword';
      if (language === 'python' && PYTHON_BUILTINS.has(token)) return 'builtin';
      if (previousWord === 'def' || previousWord === 'function' || previousWord === 'class') return 'function';
    }
    return '';
  }

  function tokenize(source, language) {
    var regex = getTokenRegex(language);
    var output = '';
    var lastIndex = 0;
    var previousWord = '';
    var match;
    while ((match = regex.exec(source)) !== null) {
      output += escapeHtml(source.slice(lastIndex, match.index));
      var token = match[0];
      var kind = tokenClass(token, language, previousWord);
      output += kind ? '<span class="nyx-tok nyx-tok-' + kind + '">' + escapeHtml(token) + '</span>' : escapeHtml(token);
      if (/^[A-Za-z_$][\w$]*$/.test(token)) previousWord = token;
      else if (!/^\s+$/.test(token)) previousWord = '';
      lastIndex = regex.lastIndex;
    }
    output += escapeHtml(source.slice(lastIndex));
    return output;
  }

  function labelLanguage(pre, language) {
    if (!pre.hasAttribute('data-language-label')) {
      var labels = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', java: 'Java', c: 'C', cpp: 'C++', csharp: 'C#' };
      pre.setAttribute('data-language-label', labels[language] || (language ? language.toUpperCase() : 'Code'));
    }
  }

  function addCopyButton(pre) {
    if (!pre.hasAttribute('data-ny-copy') || pre.querySelector('[data-ny-copy-button]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'nyx-code-copy';
    button.setAttribute('data-ny-copy-button', '');
    button.setAttribute('aria-label', 'Copy code to clipboard');
    button.textContent = 'Copy';
    pre.appendChild(button);
  }

  function highlightCode(code) {
    if (!code || code.getAttribute('data-ny-highlighted') === 'true') return;
    var language = getLanguage(code);
    if (!language) return;
    var parent = code.closest('pre');
    if (parent) {
      parent.classList.add('nyx-code-block');
      labelLanguage(parent, language);
      addCopyButton(parent);
    }
    var supported = new Set(['python', 'javascript', 'typescript', 'java', 'c', 'cpp', 'csharp', 'cs', 'go', 'rust', 'kotlin', 'swift']);
    if (!supported.has(language)) return;
    var rawText = code.textContent || '';
    code.innerHTML = tokenize(rawText, language);
    code.setAttribute('data-ny-highlighted', 'true');
  }

  function highlightAll(root) {
    root = root || document;
    var nodes = root.querySelectorAll('pre code[class*="language-"], pre code[class*="lang-"], pre code[data-language]');
    Array.prototype.forEach.call(nodes, highlightCode);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    var success = false;
    try { success = document.execCommand('copy'); } catch (error) { success = false; }
    textarea.remove();
    return success;
  }

  async function copyFromButton(button) {
    var pre = button.closest('pre');
    var code = pre && pre.querySelector('code');
    if (!code) return;
    var text = code.textContent || '';
    var originalLabel = button.textContent;
    var success = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        success = true;
      } else {
        success = fallbackCopy(text);
      }
    } catch (error) {
      success = fallbackCopy(text);
    }
    button.textContent = success ? 'Copied!' : 'Select code to copy';
    button.setAttribute('aria-label', success ? 'Code copied' : 'Copy unavailable; select code manually');
    if (!success) return;
    window.setTimeout(function () {
      if (!button.isConnected) return;
      button.textContent = originalLabel || 'Copy';
      button.setAttribute('aria-label', 'Copy code to clipboard');
    }, 1600);
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-ny-copy-button]');
    if (button) copyFromButton(button);
  });

  function init() { highlightAll(document); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();

  window.NerdlyyCodeHighlight = {
    version: VERSION,
    highlight: highlightCode,
    highlightAll: highlightAll
  };
})();
