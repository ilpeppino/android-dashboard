import type { LogEntry, LogLevel, ProjectProfile } from '../shared/types.js';

const pattern = /^(\d\d-\d\d\s\d\d:\d\d:\d\d\.\d{3})\s+(\d+)\s+(\d+)\s+([VDIWEF])\s+([^:]+):\s(.*)$/;

export function parseLogcatLine(line: string, deviceId: string, profile: ProjectProfile): LogEntry | null {
  const match = line.match(pattern);
  if (!match) return null;

  const [, ts, pid, tid, level, tagRaw, message] = match;
  const tag = tagRaw.trim();
  const lower = message.toLowerCase();
  const projectMatch =
    message.includes(profile.packageName) ||
    profile.logTags.some((t) => tag.includes(t)) ||
    profile.importantKeywords.some((kw) => lower.includes(kw.toLowerCase()));

  let category: LogEntry['category'] = 'normal';
  if (profile.crashPatterns.some((c) => message.includes(c) || tag.includes(c))) category = 'crash';
  else if (profile.anrPatterns.some((a) => message.includes(a))) category = 'anr';
  else if (level === 'E') category = 'error';

  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    raw: line,
    timestamp: ts,
    level: level as LogLevel,
    pid,
    tid,
    tag,
    message,
    deviceId,
    category,
    projectMatch
  };
}

export function shouldIgnore(entry: LogEntry, profile: ProjectProfile): boolean {
  return profile.ignoredKeywords.some((kw) => entry.message.includes(kw) || entry.tag.includes(kw));
}
