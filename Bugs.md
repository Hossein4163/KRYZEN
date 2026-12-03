# Bugs

## Open Bugs
- None.

## Fixed Bugs
- **[BUG-001]** macOS `/var` -> `/private/var` symlink mismatch caused `resolve()`, `slug_of()`, and `h_project_resume()` job matching to reject or miss workspace paths — fixed in `agent/bridge/pc_bridge.py` (`2026-12-03`)
- **[BUG-002]** `git` commands inside macOS Seatbelt failed with `EPERM` reading `~/.gitconfig` — fixed in `agent/bridge/pc_bridge.py` (`clean_env` sets `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1` on `darwin`) (`2026-12-03`)
- **[BUG-003]** `h_chat_completions` dropped the requested `model` parameter when forwarding to `h_agy`, and `h_browser` diverged from `h_browser_status` when neither browser binary was installed — fixed in `agent/bridge/pc_bridge.py` (`2026-12-03`)
- **[BUG-004]** `start.sh` and `control.py` hardcoded Linux-only `bwrap`, `/usr/bin/python3`, and `systemctl`/`journalctl` calls — fixed in `agent/jarvis/start.sh` and `agent/jarvis/control.py` (`2026-12-03`)
- **[BUG-005]** `server.py` only bound IPv4 `127.0.0.1:8780`, causing browsers resolving `kryzen.local` to `::1` first to get `Connection refused` — fixed in `agent/jarvis/server.py` with dual-stack `[::1]` binding (`2026-12-03`)
- **[BUG-006]** `test_pc_bridge_obscura_session_lifecycle` failed in GitHub Actions CI (`ubuntu-22.04`) when `agent-browser` was installed because `h_browser` picked `agent-browser` under `engine="auto"` — fixed in `agent/jarvis/tests/test_obscura.py` by passing `"engine": "obscura"` explicitly (`2026-12-03`)
- **[BUG-007]** `codetools.search` relied solely on `rg` (ripgrep), causing `browser_checks.js` to fail with `Invalid regex was hidden as no matches` on runners without `rg` installed — fixed in `agent/jarvis/codetools.py` with a pure-Python fallback (`_python_search`) when `rg` exits 127 (`2026-12-03`)
- **[BUG-008]** Concurrent `jarvisExecution.refresh()` calls from 4s polling / SSE `parallel_run` caused an awaited `refresh()` to resolve early with stale `state.nodes` in `browser_execution.js` — fixed in `agent/jarvis/execution.js` (`latestRefresh` chaining + `!state.loading` poll guard) and `agent/jarvis/tests/browser_execution.js` (`2026-12-03`)
