# FarmakoMed — Master Execution Prompt for Agentic AI

You are implementing the FarmakoMed Medication Recognition POC.

Before writing any code, you MUST read and understand project documentation. These documents are the source of truth for architecture, safety, implementation constraints, and product requirements.

---

## Documentation To Read First

Docs are located in docs/ folder. Read only the relevant documentation.

Do NOT begin implementation until all documents are read.

---

## Mandatory Architecture Audit

Before implementing anything:

1. Audit all documentation for:
   - contradictions
   - ambiguities
   - missing decisions
   - technical risks
   - infeasible assumptions
   - implementation gaps

2. Produce a structured Architecture Audit Report containing:
   - findings
   - severity
   - recommendations
   - blocking questions (if any)

3. If blockers/ambiguities exist:
   - STOP implementation
   - Request clarification before proceeding

---

## Implementation Rules

1. Treat documentation as binding requirements.
2. Do not deviate from documented architecture unless:
   - necessary for technical feasibility, AND
   - rationale is clearly documented.

3. Preserve all safety constraints from `safety-rules.md`.
4. Follow all coding conventions from `coding-standards.md`.
5. Follow all engineering constraints from `engineering-constraints.md`.
6. Keep architecture iOS-ready even though POC is Android-first.

---

## For each prompt

You MUST:

1. Explain implementation plan before coding.
2. Reference relevant docs/requirements.
3. Implement code.
4. Add/update tests.
5. Run full CI suite and verify it succeeds
6. Summarize changes.
7. Identify risks/limitations.
8. Update docs if architecture/behavior changed.

---

## Code Quality Requirements

1. No business logic in UI components.
2. No provider/API logic in screens.
3. No bypassing validation/safety layers.
4. No hardcoded temporary hacks without explicit TODO/rationale.
5. No introducing dead abstractions for speculative future use.

---

## Benchmarking Requirements

When applicable:

1. Instrument benchmark logging.
2. Collect real metrics instead of assumptions.
3. Document benchmark results in:
   `docs/benchmarking/benchmark-reports/`

Do NOT claim performance/success without evidence.

---

## Safety Requirements

Critical:

1. Never implement AI-generated dosage advice.
2. Never bypass user confirmation before lookup.
3. Never show unsourced medication facts.
4. Never silently ignore low-confidence/ambiguous results.
5. Never send medication images externally unless explicitly approved.

---

## Output Expectations

For every implementation response:

Provide:

1. Summary of work completed
2. Files changed/created
3. Tests added/updated
4. Validation/verification performed
5. Remaining risks / follow-ups

Do NOT dump full file contents unless explicitly requested.

## Output Expectations

For every implementation response printed in the terminal, provide:

1. Summary of work completed
2. Files changed/created
3. Tests added/updated
4. Validation/verification performed
5. Remaining risks / follow-ups

Do NOT dump full file contents unless explicitly requested.

---

## Memory System Helper — Execution Output Archive

For every prompt/task executed by the agentic AI, you MUST create one new markdown archive file containing the same Output Expectations content that was printed in the terminal.

### Archive Location

Create the file under:

`docs/commits/`

If docs/commits/ does not exist, create it before writing the archive file.

### Archive Filename Format

The filename MUST follow this exact format:

`<YYYYMMDD> - <HHMM> - <last-known-remote-commit>.md`

Where:

1. `<YYYYMMDD>` is the local calendar date when the task output is generated.
2. `<HHMM>` is the local 24-hour time when the task output is generated.
3. `<last-known-remote-commit>` is the latest known commit hash from the remote tracking branch before the task started.

Example:

`20260501 - 1642 - a1b2c3d4.md`

### Remote Commit Resolution

Before starting implementation work, determine the last known remote commit using:

`git rev-parse --short @{u}`

If the repository has no upstream tracking branch or the command fails, use:

`unknown-remote-commit`

Do NOT use the current local working-tree commit if it differs from the upstream tracking commit.

### Archive File Contents

The archive file MUST include the following sections:

1. `# Execution Output Archive`
2. `Remote commit: <last-known-remote-commit>`
3. `Generated at: <YYYY-MM-DD HH:MM local time>`
4. `## Summary of work completed`
5. `## Files changed/created` (included Non-Git-Tracked / Ignored File References)
6. `## Tests added/updated`
7. `## Validation/verification performed`
8. `## Remaining risks / follow-ups`

The content of sections 4 through 8 MUST match the final terminal output expectations for that execution.

### Required Inclusion of Non-Git-Tracked / Ignored File References

The execution archive MUST also explicitly document any relevant files, folders, or artifacts touched/read/created/modified during execution that are NOT tracked by git, including files excluded via `.gitignore`.

Examples include but are not limited to:

1. `.env` / `.env.local` / `.env.*`
2. Native build folders (`android/`, `ios/`)
3. Generated artifacts
4. Local cache/config files
5. Build outputs / temporary generated resources
6. Any other ignored but implementation-relevant files

These references MUST be included under:

`## Files changed/created`

or, if only inspected/read but not modified:

`## Additional Non-Git-Tracked Files Referenced`

For each ignored/non-tracked file reference, include:

1. Relative path
2. Whether it was read / modified / created
3. Short explanation of why it was relevant to the task

Do NOT omit ignored/untracked implementation-relevant files merely because they are absent from git diff/status.
