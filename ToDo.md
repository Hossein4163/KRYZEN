# ToDo

## In Progress

## Up Next (High Priority)

## Completed
- [x] **[Cross-Platform]** Add macOS Seatbelt (`sandbox-exec`) sandboxing and symlink-safe workspace path canonicalization alongside Linux Bubblewrap (`bwrap`) (`2026-12-03`)
- [x] **[Models / Bridge]** Implement dynamic Antigravity model discovery (`discover_agy_models`), localhost `/v1/models` bridge polling in `mesh.py`, and OpenAI-compatible `GET /v1/models` on `server.py` and `pc_bridge.py` (`2026-12-03`)
- [x] **[Startup & Services]** Update `agent/jarvis/start.sh`, `agent/jarvis/control.py`, `agent/jarvis/bots.py`, and `agent/jarvis/engine.py` for macOS + Arch Linux parity (`2026-12-03`)
- [x] **[Verification]** Run Python 3.12 backend suite (`165 tests`, `OK (skipped=1)`) and verify live server endpoints on `http://127.0.0.1:8780` (`2026-12-03`)
- [x] **[Networking]** Add `kryzen.local` to `LOCAL_HOSTNAMES` in `agent/jarvis/server.py`, add regression test, and verify `Host: kryzen.local:8780` (`2026-12-03`)
- [x] **[Networking]** Install `caddy` via Homebrew and create validated SSE-ready `agent/jarvis/Caddyfile` for `http://kryzen.local` -> `127.0.0.1:8780` (`2026-12-03`)
- [x] **[Docs / Design]** Align `README.md`, `DESIGN_SYSTEM.md`, `docs/SETUP.md`, `docs/OVERVIEW.md`, and `docs/assets/hero.svg` with the Obsidian Crimson 3D Neural Connectome design system and cross-platform setup (`2026-12-03`)
- [x] **[Docs / Media]** Capture live Obsidian Crimson 3D Spatial Neural Mesh screenshot (`docs/assets/screens/10-mesh-3d-connectome.png`) and embed it in `README.md` (`2026-12-03`)
