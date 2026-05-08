export type LogLevel = 'V' | 'D' | 'I' | 'W' | 'E' | 'F';

export interface ProjectProfile {
  projectName: string;
  packageName: string;
  displayName: string;
  logTags: string[];
  importantKeywords: string[];
  ignoredKeywords: string[];
  crashPatterns: string[];
  anrPatterns: string[];
  defaultFilters: {
    levels: LogLevel[];
  };
  sensitivePatterns: string[];
}

export interface DashboardConfig {
  profiles: ProjectProfile[];
  activeProject: string;
}

export interface DeviceInfo {
  id: string;
  state: string;
  model?: string;
  androidVersion?: string;
  apiLevel?: string;
  appInstalled?: boolean;
  appVersionName?: string;
  appVersionCode?: string;
}

export interface LogEntry {
  id: string;
  raw: string;
  timestamp: string;
  level: LogLevel;
  pid?: string;
  tid?: string;
  tag: string;
  message: string;
  deviceId: string;
  category?: 'crash' | 'anr' | 'error' | 'normal';
  projectMatch: boolean;
}

export interface CrashReport {
  id: string;
  timestamp: string;
  deviceId: string;
  projectName: string;
  packageName: string;
  headline: string;
  stackExcerpt: string[];
  beforeContext: LogEntry[];
  afterContext: LogEntry[];
}

export interface Session {
  id: string;
  projectName: string;
  packageName: string;
  deviceId: string;
  startedAt: string;
  endedAt?: string;
  logCount: number;
  errorCount: number;
  warningCount: number;
  crashCount: number;
  notes?: string;
}

export interface LogFilter {
  levels: LogLevel[];
  tag?: string;
  keyword?: string;
  projectOnly?: boolean;
}
