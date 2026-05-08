import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadDashboardConfig } from '../src/server/config';

describe('config', () => {
  it('validates config file', () => {
    const file = path.resolve(process.cwd(), 'test', 'tmp.config.json');
    fs.writeFileSync(
      file,
      JSON.stringify({
        profiles: [{ projectName: 'A', packageName: 'a.b', displayName: 'A', defaultFilters: { levels: ['E'] } }],
        activeProject: 'A'
      })
    );
    const cfg = loadDashboardConfig(file);
    expect(cfg.activeProject).toBe('A');
    fs.unlinkSync(file);
  });
});
