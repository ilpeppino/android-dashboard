import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { DashboardConfig } from '../shared/types.js';

const logLevelSchema = z.enum(['V', 'D', 'I', 'W', 'E', 'F']);

const profileSchema = z.object({
  projectName: z.string().min(1),
  packageName: z.string().min(1),
  displayName: z.string().min(1),
  logTags: z.array(z.string()).default([]),
  importantKeywords: z.array(z.string()).default([]),
  ignoredKeywords: z.array(z.string()).default([]),
  crashPatterns: z.array(z.string()).default([]),
  anrPatterns: z.array(z.string()).default([]),
  defaultFilters: z.object({ levels: z.array(logLevelSchema).default(['E', 'W', 'I']) }),
  sensitivePatterns: z.array(z.string()).default([])
});

const configSchema = z.object({
  profiles: z.array(profileSchema).min(1),
  activeProject: z.string().min(1)
});

export function loadDashboardConfig(configPath = 'dashboard.config.json'): DashboardConfig {
  const absPath = path.resolve(process.cwd(), configPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Config file not found: ${absPath}`);
  }

  const parsed = JSON.parse(fs.readFileSync(absPath, 'utf8'));
  const config = configSchema.parse(parsed);
  const active = config.profiles.find((p) => p.projectName === config.activeProject);
  if (!active) {
    throw new Error(`activeProject '${config.activeProject}' not found in profiles`);
  }
  return config;
}
