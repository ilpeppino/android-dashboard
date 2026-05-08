# Privacy

## Principles

- Diagnostics stay local on your Mac.
- No automatic upload.
- Export is manual action only.

## Redaction

Before export, dashboard redacts common sensitive values:

- Email addresses
- Phone numbers
- Tokens and authorization headers
- API keys
- GPS-like coordinate pairs

Project-specific sensitive patterns can be defined in `dashboard.config.json`.
