# Android Dashboard (Local Mac-Hosted)

Zero-cost local diagnostics dashboard for Android projects. It runs on your Mac, reads device/app diagnostics through `adb`, and never uploads data to external services.

## Key guarantees

- Local-first: server binds to `127.0.0.1` by default.
- No SaaS/Firebase/Sentry requirement.
- No required app-side integration for v1.
- Works with plain `adb logcat`.
- Manual exports only.

## Features in this milestone

- Local web dashboard at `http://localhost:5173`
- Device discovery via `adb devices -l`
- Project profile loading from `dashboard.config.json`
- Live logcat streaming (WebSocket)
- Search + level filtering
- Crash pattern detection (basic)
- Session start/stop + local SQLite persistence
- JSON and TXT export with redaction

## Start

1. `npm install`
2. `npm run dev`
3. Open `http://localhost:5173`

Server API/WebSocket runs on `http://127.0.0.1:8787`.

## Configure projects

Edit `dashboard.config.json` and add profiles under `profiles`. Set `activeProject` to one profile name.

## Connect a device

1. Enable USB debugging on Android device.
2. Connect by USB.
3. Verify with `adb devices`.
4. In dashboard: Devices -> Refresh -> select device -> start stream.

## Exports

Export files are stored in `.dashboard/exports` and are never uploaded automatically.

## Docs

- `docs/architecture.md`
- `docs/configuration.md`
- `docs/privacy.md`
- `docs/troubleshooting.md`
