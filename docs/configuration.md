# Configuration

Main file: `dashboard.config.json`

Required top-level fields:

- `profiles`: array of project profiles
- `activeProject`: profile name

Each profile supports:

- `projectName`, `displayName`, `packageName`
- `logTags`, `importantKeywords`, `ignoredKeywords`
- `crashPatterns`, `anrPatterns`
- `defaultFilters.levels`
- `sensitivePatterns`

Reload config at runtime via `POST /api/projects/reload`.
