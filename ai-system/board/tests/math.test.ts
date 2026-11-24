import { describe, expect, it } from 'vitest';
import { parseMathExpression, serializeMathML } from '../src/math.js';

describe('bounded mathematical notation', () => {
  it('formats powers, subscripts, fractions, roots, operators, and Greek letters as MathML', () => {
    const markup = serializeMathML('v_0 = \\frac{1}{2}gt^2 + \\sqrt{x} + \\theta', true);
    expect(markup).toContain('display="block"');
    expect(markup).toContain('<msub><mi>v</mi><mn>0</mn></msub>');
    expect(markup).toContain('<mfrac><mn>1</mn><mn>2</mn></mfrac>');
    expect(markup).toContain('<msup><mi>t</mi><mn>2</mn></msup>');
    expect(markup).toContain('<msqrt><mi>x</mi></msqrt>');
    expect(markup).toContain('<mi>θ</mi>');
  });

  it('escapes labels and rejects markup, unknown commands, malformed groups, and unsafe characters', () => {
    expect(serializeMathML('x \\lt y', false)).toContain('aria-label="x \\lt y"');
    expect(serializeMathML('x \\lt y', false)).toContain('<mo>&lt;</mo>');
    for (const expression of ['\\unknown{x}', '\\frac{1}', 'x^{2', '<script>', 'x\u0000']) {
      expect(() => parseMathExpression(expression)).toThrow(TypeError);
    }
  });
});
