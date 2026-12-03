# K.R.Y.Z.E.N Ground-Up Logic Repair, Obsidian Crimson Redesign & 3D WebGL Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or parallel worker delegation. Execute task-by-task with verification after every slice.

**Goal:** Repair every broken backend/frontend logic flow in K.R.Y.Z.E.N, unify the UI under an Awwwards-grade Obsidian Black & Crimson Red design system, integrate interactive Three.js 3D + GSAP/Lenis experiences directly into Home and Agent Mesh (Approach A), and deliver a standalone 5-chapter 3D scroll-world showcase at `/showcase` (Approach B).

**Architecture:** Preserve all existing Mission Control HTTP/SSE APIs and DOM invariants so all 151 Python unit tests and browser QA contracts pass, while adding `bot_id`/routine execution tracking in `pc_bridge.py` + `bots.py` + `server.py`, fixing JS bugs in `index.html` / `journey.js` / `bots.js` / `studio.js` / `palette.js`, unifying CSS in `ui/crimson-obsidian.css`, and powering both integrated 3D (`ui/mesh3d.js`) and standalone 3D scrollytelling (`showcase.html` + `ui/showcase.js`) via local vendored Three.js + GSAP + Lenis.

**Tech Stack:** Python 3 stdlib (`http.server`, `unittest`), Vanilla ES Modules, Three.js `0.187.0`, GSAP `3.15.1` + `ScrollTrigger`, Lenis `1.3.28`.

**Spec:** `DESIGN_SYSTEM.md`

---

## Global Constraints
- Zero third-party Python pip dependencies (`server.py` and `pc_bridge.py` remain pure stdlib).
- Zero external CDN runtime dependencies for JS/3D/motion libraries (load strictly from `/assets/vendor/`).
- Preserve all DOM selectors and invariants tested by `browser_layout.js`, `browser_workspace.js`, `browser_pwa.js`, and `test_milestone4.py`.
- Obsidian Black (`#050507`–`#121216`) + Crimson Red (`#E60000` / `#FF2A2A` / `#FF4D4D`) palette everywhere; zero leftover lavender/cyan defaults.
- Full `prefers-reduced-motion: reduce` support, WebGL context-loss/fallback poster handling, and explicit GPU resource disposal.

## Review Focus
1. Reloading the page while in `bots` mode must restore `bots` instead of resetting to `home`.
2. Running a bot task must propagate `bot_id` into `pc_bridge` `JOBS` so `/api/bots` and `/api/bots/computer` show live `running` status and recent jobs.
3. Clicking `#btnToggleAddRef` or `.slash-btn` in Code Dock must trigger exactly once (no duplicate event listeners).
4. Clicking Project Docs / Files (`openFile`) must switch to `.inspector-tabs [data-pane="pFiles"]` without throwing a null-reference error.
5. Switching between `2D Telemetry` and `3D Spatial` in Agent Mesh must clean up WebGL resources cleanly without breaking `#jrWorld` SVG layout checks.

---

### Task 1: Backend & Bridge Logic Repair
**Files:**
- Modify: `agent/bridge/pc_bridge.py`, `agent/jarvis/codetools.py`, `agent/jarvis/bots.py`, `agent/jarvis/control.py`, `agent/jarvis/server.py`, `agent/jarvis/engine.py`
- Test: `agent/jarvis/tests/test_bots.py`, `agent/jarvis/tests/test_server.py`
- Verify: `python3 -m unittest discover -s agent/jarvis/tests`

### Task 2: Core Frontend Logic & Mesh Repair (Approach A Foundation)
**Files:**
- Modify: `agent/jarvis/ui/mesh.css`, `agent/jarvis/assets/journey.js`, `agent/jarvis/ui/bots.js`, `agent/jarvis/studio.js`, `agent/jarvis/ui/palette.js`, `agent/jarvis/index.html`
- Test: `agent/jarvis/tests/test_milestone4.py`
- Verify: `python3 -m unittest agent/jarvis/tests/test_milestone4.py agent/jarvis/tests/test_bots.py`

### Task 3: Obsidian Crimson Design System & Integrated 3D + GSAP/Lenis (Approach A)
**Files:**
- Create: `agent/jarvis/ui/crimson-obsidian.css`, `agent/jarvis/ui/mesh3d.js`
- Modify: `agent/jarvis/index.html`, `agent/jarvis/ui/app.js`, `agent/jarvis/ui/dashboard.js`, `agent/jarvis/ui/workspace.css`, `agent/jarvis/ui/modernist.css`
- Verify: Live Chromium headless check on `/` (desktop `1440x900`, mobile `390x844`), zero console errors, 3D WebGL active, zero lavender/cyan overrides.

### Task 4: Standalone Awwwards 3D Scroll-World Showcase (Approach B)
**Files:**
- Create: `agent/jarvis/showcase.html`, `agent/jarvis/ui/showcase.css`, `agent/jarvis/ui/showcase.js`
- Verify: Live Chromium headless check on `/showcase` across 5 chapters at `1440x900`, `768x1024`, `390x844`, reduced-motion check, WebGL fallback check, zero console errors.

### Task 5: Comprehensive Tests, Logs & Final Verification
**Files:**
- Modify: `agent/jarvis/tests/test_bots.py`, `agent/jarvis/tests/test_server.py`, `DEVLOG.md`, `TODOLOG.md`, `UNDONELOG.md`
- Verify: Full `python3 -m unittest discover -s agent/jarvis/tests`, `run_browser_qa.py`, and Playwright visual/DOM/WebGL QA script.
