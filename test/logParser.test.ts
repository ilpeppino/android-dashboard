import { describe, expect, it } from 'vitest';
import { parseLogcatLine } from '../src/server/logParser';
import type { ProjectProfile } from '../src/shared/types';

const profile: ProjectProfile = {
  projectName: 'Test',
  packageName: 'com.test.app',
  displayName: 'Test',
  logTags: ['ReactNativeJS'],
  importantKeywords: ['error'],
  ignoredKeywords: [],
  crashPatterns: ['FATAL EXCEPTION'],
  anrPatterns: ['ANR in'],
  defaultFilters: { levels: ['E'] },
  sensitivePatterns: []
};

describe('log parser', () => {
  it('parses threadtime line', () => {
    const line = '05-08 12:34:56.123  1234  5678 E AndroidRuntime: FATAL EXCEPTION: main';
    const out = parseLogcatLine(line, 'emulator-5554', profile);
    expect(out?.level).toBe('E');
    expect(out?.tag).toBe('AndroidRuntime');
    expect(out?.category).toBe('crash');
  });
});
