import { describe, expect, it } from 'vitest';
import { redactText } from '../src/server/redaction';

describe('export redaction behavior', () => {
  it('applies custom sensitive patterns', () => {
    const out = redactText('patient note secretPhrase', ['secretPhrase']);
    expect(out).toContain('[REDACTED]');
  });
});
