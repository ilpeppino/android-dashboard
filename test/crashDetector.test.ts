import { describe, expect, it } from 'vitest';
import { detectCrash } from '../src/server/crashDetector';
import type { LogEntry, ProjectProfile } from '../src/shared/types';

const profile: ProjectProfile = {
  projectName: 'P',
  packageName: 'com.p',
  displayName: 'P',
  logTags: [],
  importantKeywords: [],
  ignoredKeywords: [],
  crashPatterns: ['FATAL EXCEPTION'],
  anrPatterns: [],
  defaultFilters: { levels: ['E'] },
  sensitivePatterns: []
};

const mk = (message: string): LogEntry => ({
  id: Math.random().toString(),
  raw: message,
  timestamp: '05-08 12:00:00.000',
  level: 'E',
  tag: 'AndroidRuntime',
  message,
  deviceId: 'd1',
  projectMatch: true
});

describe('crash detector', () => {
  it('detects crash from pattern', () => {
    const crash = detectCrash([mk('FATAL EXCEPTION: main')], profile);
    expect(crash).not.toBeNull();
  });
});
