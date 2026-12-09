import { describe, expect, it } from 'vitest';
import { DEFAULT_MAIN_FILE, migrateLegacyDefaultStdin } from './ideData';

describe('Python IDE interactive stdin defaults', () => {
  it('starts the untouched starter file with no pre-fed answer', () => {
    expect(DEFAULT_MAIN_FILE.stdin).toBe('');
    expect(DEFAULT_MAIN_FILE.content).toContain('name = input().strip()');
  });

  it('migrates the old seeded starter answer to live input', () => {
    const legacy = {
      ...DEFAULT_MAIN_FILE,
      stdin: 'Faheem\n',
    };
    expect(migrateLegacyDefaultStdin(legacy).stdin).toBe('');
  });

  it('preserves learner-edited code and pre-fed stdin values', () => {
    const customized = {
      ...DEFAULT_MAIN_FILE,
      content: DEFAULT_MAIN_FILE.content + '\n# learner edit',
      stdin: 'Ayesha\n',
    };
    expect(migrateLegacyDefaultStdin(customized)).toEqual(customized);
  });
});
