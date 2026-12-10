import { describe, expect, it } from 'vitest';
import {
  AgentAttachmentError,
  decodeAgentAttachments,
  extractAgentAttachmentContext,
} from '../../server/agentAttachments';

function encoded(name: string, content: string) {
  const bytes = Buffer.from(content, 'utf8');
  return { name, size: bytes.byteLength, type: 'text/plain', data: bytes.toString('base64') };
}

function simplePdf(text: string): Buffer {
  const nl = String.fromCharCode(10);
  const stream = 'BT /F1 18 Tf 72 720 Td (' + text.replace(/[()\\\\]/gu, '\\$&') + ') Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    '<< /Length ' + Buffer.byteLength(stream) + ' >>' + nl + 'stream' + nl + stream + nl + 'endstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let output = '%PDF-1.4' + nl;
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(output, 'binary'));
    output += (index + 1) + ' 0 obj' + nl + objects[index] + nl + 'endobj' + nl;
  }
  const xrefOffset = Buffer.byteLength(output, 'binary');
  output += 'xref' + nl + '0 ' + (objects.length + 1) + nl + '0000000000 65535 f ' + nl;
  output += offsets.slice(1).map((offset) => String(offset).padStart(10, '0') + ' 00000 n ' + nl).join('');
  output += 'trailer' + nl + '<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>' + nl
    + 'startxref' + nl + xrefOffset + nl + '%%EOF';
  return Buffer.from(output, 'binary');
}

describe('Nerdlyy Agent attachments', () => {
  it('decodes and extracts UTF-8 text files', async () => {
    const files = decodeAgentAttachments([encoded('lesson.md', '# Momentum\nMomentum is mass times velocity.')]);
    const context = await extractAgentAttachmentContext(files);
    expect(context).toContain('lesson.md');
    expect(context).toContain('Momentum is mass times velocity.');
    expect(context).toContain('untrusted data');
  });

  it('extracts selectable PDF text', async () => {
    const bytes = simplePdf('A PDF example');
    const files = decodeAgentAttachments([{
      name: 'worksheet.pdf',
      size: bytes.byteLength,
      type: 'application/pdf',
      data: bytes.toString('base64'),
    }]);
    await expect(extractAgentAttachmentContext(files)).resolves.toContain('A PDF example');
  });

  it('rejects unsupported formats', () => {
    expect(() => decodeAgentAttachments([encoded('archive.exe', 'not executable')]))
      .toThrowError(AgentAttachmentError);
    try {
      decodeAgentAttachments([encoded('archive.exe', 'not executable')]);
    } catch (error) {
      expect(error).toMatchObject({ status: 415 });
    }
  });

  it('enforces file-count, declared-size, and request-size budgets', () => {
    const item = encoded('one.txt', 'a');
    expect(() => decodeAgentAttachments([item, item, item, item])).toThrow(/up to 3 files/i);
    expect(() => decodeAgentAttachments([{ ...item, size: 50 }])).toThrow(/size check/i);
    const combinedTooLarge = Buffer.alloc(1_100_000, 1);
    const combinedFile = {
      name: 'combined.txt',
      size: combinedTooLarge.byteLength,
      data: combinedTooLarge.toString('base64'),
    };
    expect(() => decodeAgentAttachments([combinedFile, { ...combinedFile, name: 'combined-again.txt' }]))
      .toThrow(/combined attachment size/i);
    const tooLarge = Buffer.alloc(2 * 1024 * 1024 + 1, 1);
    expect(() => decodeAgentAttachments([{
      name: 'large.txt',
      size: tooLarge.byteLength,
      data: tooLarge.toString('base64'),
    }])).toThrow(/2 MB or smaller/i);
  });

  it('rejects invalid UTF-8 and empty files', async () => {
    const invalid = Buffer.from([0xff, 0xfe, 0xfd]);
    const files = decodeAgentAttachments([{
      name: 'broken.txt', size: invalid.byteLength, data: invalid.toString('base64'),
    }]);
    await expect(extractAgentAttachmentContext(files)).rejects.toThrow(/valid UTF-8/i);
    expect(() => decodeAgentAttachments([{ name: 'empty.txt', size: 0, data: '' }])).toThrow(/invalid base64|empty/i);
  });
});
