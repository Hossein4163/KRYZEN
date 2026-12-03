# Bugs

## Open Bugs
- None.

## Fixed Bugs
- **[BUG-001]** macOS `/var` -> `/private/var` symlink mismatch caused `resolve()`, `slug_of()`, and `h_project_resume()` job matching to reject or miss workspace paths — fixed in `agent/bridge/pc_bridge.py` (`2026-12-03`)
- **[BUG-002]** `git` commands inside macOS Seatbelt failed with `EPERM` reading `~/.gitconfig` — fixed in `agent/bridge/pc_bridge.py` (`clean_env` sets `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1` on `darwin`) (`2026-12-03`)
- **[BUG-003]** `h_chat_completions` dropped the requested `model` parameter when forwarding to `h_agy`, and `h_browser` diverged from `h_browser_status` when neither browser binary was installed — fixed in `agent/bridge/pc_bridge.py` (`2026-12-03`)
- **[BUG-004]** `start.sh` and `control.py` hardcoded Linux-only `bwrap`, `/usr/bin/python3`, and `systemctl`/`journalctl` calls — fixed in `agent/jarvis/start.sh` and `agent/jarvis/control.py` (`2026-12-03`)
- **[BUG-005]** `server.py` only bound IPv4 `127.0.0.1:8780`, causing browsers resolving `kryzen.local` to `::1` first to get `Connection refused` — fixed in `agent/jarvis/server.py` with dual-stack `[::1]` binding (`2026-12-03`)
