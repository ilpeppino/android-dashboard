# Architecture

## Layers

1. Web UI (React + Vite)
2. Local server (Express + WebSocket)
3. Android tooling integration via `adb`

## Local-only model

- Server default host: `127.0.0.1`
- No external telemetry, no cloud backend.

## Runtime flow

1. UI calls `/api/devices`.
2. Server runs `adb devices -l` + optional `getprop`/`dumpsys`.
3. UI starts streaming with `/api/logs/start`.
4. Server runs `adb -s <id> logcat -v threadtime`.
5. Lines are parsed, filtered, broadcast via `/ws`, and optionally persisted during active session.

## Storage

- SQLite at `.dashboard/dashboard.sqlite`
- Tables: `sessions`, `logs`, `crashes`
