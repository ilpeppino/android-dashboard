import { describe, expect, it } from 'vitest';

describe('adb wrapper', () => {
  it('module exports callable functions', async () => {
    const mod = await import('../src/server/adb');
    expect(typeof mod.listDevices).toBe('function');
    expect(typeof mod.adbExists).toBe('function');
    expect(typeof mod.startLogcatStream).toBe('function');
  });
});
