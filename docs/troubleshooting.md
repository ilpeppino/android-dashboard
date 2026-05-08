# Troubleshooting

## adb not found

- Install Android platform-tools.
- Confirm `adb version` works in terminal.

## No devices

- Run `adb devices`.
- Accept USB debugging prompt on device.
- Reconnect cable or restart adb server.

## Unauthorized device

- Revoke and re-allow USB debugging authorization.

## Stream stops unexpectedly

- Check cable/Wi-Fi stability.
- Restart stream from dashboard.

## Config errors

- Validate JSON syntax.
- Ensure `activeProject` matches one profile's `projectName`.
