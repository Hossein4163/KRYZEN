# `agent/jarvis/assets/` — Static Assets & Telemetry Mesh Runtime

## Scope & Responsibility
Static icons, fonts, PWA icons, SVG honeycomb telemetry engine (`journey.js`), base design tokens (`modernist.css`), and vendored frontend libraries (`vendor/`).

## Architectural Rules
- Served strictly under `/assets/` with path-traversal and symlink protections in `server.py`.
- No unverified external runtime CDN scripts.
