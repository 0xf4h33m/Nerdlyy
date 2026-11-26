/* Native MathML helper — no TeX parser, third-party dependency or network request. */
(function () {
  'use strict';

  var MATH_NS = 'http://www.w3.org/1998/Math/MathML';
  var ALLOWED_TAGS = new Set(('math mrow mi mn mo mtext mspace ms mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd menclose mpadded mphantom mstyle').split(' '));
  var ALLOWED_ATTRIBUTES = new Set(('display mathvariant mathsize stretchy fence separator accent accentunder open close columnalign rowalign columnspacing rowspacing linethickness bevelled displaystyle scriptlevel lspace rspace width height depth align notation dir minsize maxsize movablelimits largeop form').split(' '));

  function resolveTarget(target) {
    if (typeof target === 'string') return document.querySelector(target);
    return target && target.nodeType === 1 ? target : null;
  }

  function copySafeNode(source, destinationDocument) {
    if (source.nodeType === Node.TEXT_NODE) return destinationDocument.createTextNode(source.nodeValue || '');
    if (source.nodeType !== Node.ELEMENT_NODE) return null;
    var tagName = source.localName;
    if (!ALLOWED_TAGS.has(tagName)) throw new Error('Unsupported MathML element: ' + tagName);
    var element = destinationDocument.createElementNS(MATH_NS, tagName);
    Array.prototype.forEach.call(source.attributes, function (attribute) {
      if (ALLOWED_ATTRIBUTES.has(attribute.name) && /^[a-zA-Z0-9 .,%+-]*$/.test(attribute.value)) {
        element.setAttribute(attribute.name, attribute.value);
      }
    });
    Array.prototype.forEach.call(source.childNodes, function (child) {
      var safeChild = copySafeNode(child, destinationDocument);
      if (safeChild) element.appendChild(safeChild);
    });
    return element;
  }

  function render(target, mathMLMarkup, options) {
    var container = resolveTarget(target);
    if (!container) return { ok: false, error: 'Target element was not found.' };
    if (typeof mathMLMarkup !== 'string' || !mathMLMarkup.trim()) return { ok: false, error: 'MathML markup must be a non-empty string.' };

    var parsed = new DOMParser().parseFromString(mathMLMarkup, 'application/xml');
    if (parsed.querySelector('parsererror')) return { ok: false, error: 'Invalid MathML XML.' };
    var root = parsed.documentElement;
    if (!root || root.localName !== 'math' || root.namespaceURI !== MATH_NS) {
      return { ok: false, error: 'Expected a MathML <math> root with the standard MathML namespace.' };
    }

    try {
      var safeMath = copySafeNode(root, document);
      safeMath.classList.add('nyx-math-native');
      var settings = options || {};
      if (settings.displayBlock) safeMath.setAttribute('display', 'block');
      if (typeof settings.label === 'string' && settings.label.trim()) safeMath.setAttribute('aria-label', settings.label.trim());
      container.classList.add('nyx-math-rendered');
      container.replaceChildren(safeMath);
      return { ok: true, element: safeMath };
    } catch (error) {
      return { ok: false, error: error && error.message ? error.message : 'Unable to render MathML.' };
    }
  }

  window.NerdlyyMathML = { render: render, namespace: MATH_NS };
})();
