# UnDone

## Partially Implemented
- **Optional Browser Engines on macOS**
  - Location: `agent/bridge/pc_bridge.py` (`check_obscura_available`, `check_agent_browser_available`)
  - Done so far: `h_browser` and `h_browser_status` degrade cleanly and pass unit tests without external browser binaries installed.
  - Remaining: Install `obscura` (`/usr/local/bin/obscura`) or `agent-browser` on macOS if headless browser E2E runs (`run_browser_qa.py`) are needed locally.

## Blocked / Paused
- None.
