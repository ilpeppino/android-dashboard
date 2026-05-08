import type { CrashReport, LogEntry, ProjectProfile } from '../shared/types.js';

export function detectCrash(entries: LogEntry[], profile: ProjectProfile): CrashReport | null {
  const idx = entries.findIndex(
    (entry) =>
      entry.category === 'crash' ||
      profile.crashPatterns.some((p) => entry.message.includes(p) || entry.tag.includes(p))
  );

  if (idx === -1) return null;
  const focus = entries[idx];
  const beforeContext = entries.slice(Math.max(0, idx - 20), idx);
  const afterContext = entries.slice(idx + 1, idx + 21);
  const excerpt = [focus.message, ...afterContext.slice(0, 4).map((e) => e.message)];

  return {
    id: `crash-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    timestamp: focus.timestamp,
    deviceId: focus.deviceId,
    projectName: profile.projectName,
    packageName: profile.packageName,
    headline: focus.message.slice(0, 180),
    stackExcerpt: excerpt,
    beforeContext,
    afterContext
  };
}
