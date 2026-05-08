import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadDashboardConfig } from '../src/server/config';

describe('invalid config', () => {
  it('throws when active project missing', () => {
    const file = path.resolve(process.cwd(), 'test', 'bad.config.json');
    fs.writeFileSync(file, JSON.stringify({ profiles: [{ projectName: 'A', packageName: 'a.b', displayName: 'A', defaultFilters: { levels: ['E'] } }], activeProject: 'B' }));
    expect(() => loadDashboardConfig(file)).toThrow();
    fs.unlinkSync(file);
  });
});
