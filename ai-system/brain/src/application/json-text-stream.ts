/** Extracts only the top-level JSON string field `text`; incomplete JSON is never emitted as a completed object. */
export class JsonTextStreamDecoder {
  private state: 'root' | 'key-start' | 'key' | 'colon' | 'value-start' | 'target' | 'target-escape' | 'target-unicode' | 'skip-string' | 'skip-composite' | 'skip-primitive' | 'after-value' | 'done' | 'invalid' = 'root';
  private keyRaw = '';
  private rootKey = '';
  private keyEscaped = false;
  private escaped = false;
  private nestedString = false;
  private nestedEscaped = false;
  private compositeDepth = 0;
  private unicodeDigits = '';
  private targetClosed = false;
  private decodedText = '';

  get text(): string { return this.decodedText; }

  async push(chunk: string, onText: (text: string) => void | Promise<void>): Promise<void> {
    let delta = '';
    for (const char of chunk) {
      switch (this.state) {
        case 'root':
          if (/\s/.test(char)) break;
          this.state = char === '{' ? 'key-start' : 'invalid';
          break;
        case 'key-start':
          if (/\s/.test(char)) break;
          if (char === '}') this.state = 'done';
          else if (char === '"') { this.keyRaw = '"'; this.keyEscaped = false; this.state = 'key'; }
          else this.state = 'invalid';
          break;
        case 'key':
          this.keyRaw += char;
          if (this.keyEscaped) this.keyEscaped = false;
          else if (char === '\\') this.keyEscaped = true;
          else if (char === '"') {
            try { this.rootKey = JSON.parse(this.keyRaw) as string; this.state = 'colon'; }
            catch { this.state = 'invalid'; }
          }
          break;
        case 'colon':
          if (/\s/.test(char)) break;
          this.state = char === ':' ? 'value-start' : 'invalid';
          break;
        case 'value-start':
          if (/\s/.test(char)) break;
          if (this.rootKey === 'text' && char === '"') {
            this.state = 'target';
            this.targetClosed = false;
          } else if (char === '"') {
            this.state = 'skip-string';
            this.escaped = false;
          } else if (char === '{' || char === '[') {
            this.compositeDepth = 1;
            this.nestedString = false;
            this.nestedEscaped = false;
            this.state = 'skip-composite';
          } else if (char === ',' || char === '}') this.state = 'invalid';
          else this.state = 'skip-primitive';
          break;
        case 'target':
          if (char === '"') { this.targetClosed = true; this.state = 'after-value'; }
          else if (char === '\\') this.state = 'target-escape';
          else if (char.charCodeAt(0) < 0x20) this.state = 'invalid';
          else delta += char;
          break;
        case 'target-escape':
          if (char === 'u') { this.unicodeDigits = ''; this.state = 'target-unicode'; }
          else {
            const escaped = ({ '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' } as Record<string, string>)[char];
            if (escaped === undefined) this.state = 'invalid';
            else { delta += escaped; this.state = 'target'; }
          }
          break;
        case 'target-unicode':
          if (!/[\da-f]/i.test(char)) this.state = 'invalid';
          else {
            this.unicodeDigits += char;
            if (this.unicodeDigits.length === 4) {
              delta += String.fromCharCode(Number.parseInt(this.unicodeDigits, 16));
              this.state = 'target';
            }
          }
          break;
        case 'skip-string':
          if (this.escaped) this.escaped = false;
          else if (char === '\\') this.escaped = true;
          else if (char === '"') this.state = 'after-value';
          break;
        case 'skip-composite':
          if (this.nestedString) {
            if (this.nestedEscaped) this.nestedEscaped = false;
            else if (char === '\\') this.nestedEscaped = true;
            else if (char === '"') this.nestedString = false;
          } else if (char === '"') this.nestedString = true;
          else if (char === '{' || char === '[') this.compositeDepth += 1;
          else if (char === '}' || char === ']') {
            this.compositeDepth -= 1;
            if (this.compositeDepth === 0) this.state = 'after-value';
          }
          break;
        case 'skip-primitive':
          if (char === ',') this.state = 'key-start';
          else if (char === '}') this.state = 'done';
          break;
        case 'after-value':
          if (/\s/.test(char)) break;
          if (char === ',') this.state = 'key-start';
          else if (char === '}') this.state = 'done';
          else this.state = 'invalid';
          break;
        case 'done':
        case 'invalid':
          break;
      }
    }
    if (delta) {
      this.decodedText += delta;
      await onText(delta);
    }
  }

  isComplete(text: string): boolean {
    return this.targetClosed && this.state === 'done' && this.decodedText === text;
  }
}
