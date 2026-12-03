# K.R.Y.Z.E.N — Blockers, Incomplete Work & Known Edge Cases (`UNDONELOG.md`)

- [x] Pre-existing `test_milestone4.py::Milestone4MeshTests::test_mesh_hidable_drawer_and_scrolling` resolved by restoring `.jr-agent-drawer.hidden { transform: translateX(100%); }` in `agent/jarvis/ui/mesh.css`.
- [x] `run_browser_qa.py` `mise` shim issue bypassed cleanly during QA by prepending `/home/kryazzy/.local/share/mise/installs/node/26.8.2/bin` to `PATH` (172/172 browser QA assertions passed).
- [ ] Pre-existing standalone script `test_honeycomb_anatomy.mjs` still targets older class names (`jr-stage-hex`, `jr-agent-cell`) rather than current `jr-stage-box` / `jr-card-bg` SVG primitives (kept untouched out of scope unless legacy script update is requested).
- [ ] Note: If an older pre-existing `agent/jarvis/server.py` daemon process is running from before edits, restart it to serve updated backend routes (`/showcase`, `/api/bots/routine/*`, UI defaults).
