import { describe, expect, it } from 'vitest';
import { redactText } from '../src/server/redaction';

describe('redaction', () => {
  it('redacts sensitive values', () => {
    const input = 'email john@doe.com token=abc123 apiKey=xyz phone +1 555-212-1212';
    const out = redactText(input);
    expect(out).not.toContain('john@doe.com');
    expect(out).not.toContain('abc123');
    expect(out).not.toContain('xyz');
  });
});
