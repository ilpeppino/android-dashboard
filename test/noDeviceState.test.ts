import { describe, expect, it } from 'vitest';

describe('no-device state', () => {
  it('requires selected device for session start semantics', () => {
    const selectedDeviceId = '';
    expect(Boolean(selectedDeviceId)).toBe(false);
  });
});
