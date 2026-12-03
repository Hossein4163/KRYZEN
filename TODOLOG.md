# K.R.Y.Z.E.N — Active Prioritized Checklist (`TODOLOG.md`)

## Phase 1: Foundations, Design System & Plan
- [x] Audit full codebase and existing test suite (`151` Python tests + `.mjs` & browser QA suites).
- [x] Vendor `three@0.187.0`, `gsap@3.15.1`, and `lenis@1.3.28` locally under `agent/jarvis/assets/vendor/`.
- [x] Create mandatory tracking logs (`DEVLOG.md`, `TODOLOG.md`, `UNDONELOG.md`, `BACKLOG.md`), `DESIGN_SYSTEM.md`, and implementation plan.

## Phase 2: Backend & Core Logic Repair
- [x] Fix `agent/bridge/pc_bridge.py` (`JOBS` metadata for `bot_id`/`agent`, `/agy` metadata pass-through, archived job metadata).
- [x] Fix `agent/jarvis/bots.py` & `agent/jarvis/codetools.py` (`bot_id` propagation, empty-slug workspace fallback, `run_routine`, `delete_routine`, live status).
- [x] Fix `agent/jarvis/control.py` (`UI_DEFAULTS` Obsidian/Crimson `#e60000` + legacy migration), `agent/jarvis/server.py` (`.mjs` MIME type, `/showcase` + `/landing` routes, `/api/bots/routine/run`, `/api/bots/routine/delete`, clean HTTP error codes on exceptions).
- [x] Fix `agent/jarvis/engine.py` (`_read_agy_stream` / `_agy_text` structured stream error capture & empty output handling).

## Phase 3: Frontend Logic Repair & Obsidian Crimson Redesign (Approach A)
- [x] Fix `agent/jarvis/ui/mesh.css` (`.jr-agent-drawer.hidden`, Obsidian/Crimson tokens) so `test_milestone4.py` passes.
- [x] Fix `agent/jarvis/assets/journey.js` (`#jrModelSwap` persistence to `/api/mesh/save`, `resetRun()` restoring `metricEl`, live 3D bridge events).
- [x] Fix `agent/jarvis/ui/bots.js` (wire `#editBotBtn`, `#deleteBotBtn`, `#checkComputerStatusBtn`, `#addRoutineBtn`, `.run-routine-btn`, `.delete-routine-btn`, live `/api/bots/computer` & job log polling).
- [x] Fix `agent/jarvis/studio.js` & `agent/jarvis/ui/palette.js` (include `'bots'` and `'showcase'` navigation).
- [x] Fix `agent/jarvis/index.html` (`openFile()` selector `.inspector-tabs`, deduplicate `.slash-btn`/`dTest`/`dRefs` handlers, remove inline lavender/blue styles, add 3D Mesh toggle & 3D Home host + GSAP/Lenis polish).
- [x] Author `agent/jarvis/ui/crimson-obsidian.css` unifying all tokens to Obsidian Black & Crimson Red with tactile micro-motion, custom cursor, and `prefers-reduced-motion` support.
- [x] Build `agent/jarvis/ui/mesh3d.js` (Three.js 3D Spatial Agent Mesh + Home 3D Neural Core with DPR cap `[1, 2]`, ACESFilmic tone mapping, raycasting, live SSE telemetry pulses, visibility pause, and full VRAM disposal).

## Phase 4: Standalone Awwwards 3D Scroll-World Showcase (Approach B)
- [x] Build `agent/jarvis/showcase.html`, `agent/jarvis/ui/showcase.css`, and `agent/jarvis/ui/showcase.js` (Lenis + GSAP ScrollTrigger + persistent Three.js world with 5 authored chapters, kinetic typography, masked reveals, magnetic CTAs, WebGL/reduced-motion fallbacks).

## Phase 5: Documentation & Full Verification
- [x] Add/verify directory `README.md` invariants and docstrings across all touched modules.
- [x] Write/update unit and browser tests (`test_bots.py`, `test_milestone4.py`, `test_server.py`, plus showcase & 3D verification).
- [x] Run full Python `unittest` suite, `run_browser_qa.py`, headless Chromium/Playwright visual & console verification across desktop/tablet/mobile viewports, and inspect screenshots.

## Phase 6: 3D Brain Neural Network (Connectome) & Performance Hardening
- [x] Create `agent/jarvis/ui/brain3d.js` (procedural sculpted hemispheres, cerebellum, brainstem, GLSL cortical gyri/sulci + active lobe firing shaders, single-draw-call white-matter axonal tracts, and GPU synaptic cloud).
- [x] Upgrade `mountHomeHero3D` & `mountSpatialMesh3D` in `agent/jarvis/ui/mesh3d.js` to the 3D Brain Connectome, remove permanent stage/agent boxes from the brain, add active-only neural firing animations, switch to `THREE.Timer`, throttle raycasting, and cap DPR `<= 1.5`.
- [x] Upgrade `KryzenScrollWorld` in `agent/jarvis/ui/showcase.js` & `showcase.html`/`showcase.css` to the 3D Brain Connectome across all 5 scroll chapters.
- [x] Eliminate heavy CSS blur/animation lag (`crimson-obsidian.css`), competing GSAP/Lenis/pointer-ripple loops (`app.js`), and ornamental `.kz-drop-orb` blobs (`dashboard.js`).
- [x] Update `agent/jarvis/ui/README.md`, `agent/jarvis/tests/test_server.py`, and run full verification (`unittest`, `run_browser_qa.py`, and headless Chromium WebGL visual QA).

## Phase 7: Awwwards System Evolution & Next-Gen Mesh Redesign
- [x] Enhance `brain3d.js` cortex micro-vascular shader and export `createNeuronSomaMaterial`, `createAxonalConduitMaterial`, and `createSynapticHaloRingMaterial`.
- [x] Upgrade `mesh3d.js` (`mountHomeHero3D` & `mountSpatialMesh3D`) to translucent Neuron Soma glass orbs, plasma nuclei, `SynapticHaloRing`, and flowing `AxonalConduit` shaders.
- [x] Evolve `/showcase` (`showcase.js`, `showcase.html`, `showcase.css`) with next-gen 3D shaders, Ch01 headline clearance, `#scPreloader` curtain reveal, `#scCascadeBtn` (`Fire Neural Cascade`), and zero card `backdrop-filter` blur.
- [x] Polish Mission Control (`dashboard.js`, `crimson-obsidian.css`, `mesh.css`) with `cleanEditorialCopy`, unified `--ease-editorial` GPU motion, and Obsidian/Crimson 2D mesh styling.
- [x] Run full Python `unittest` suite, `run_browser_qa.py`, and Playwright WebGL/cascade screenshot verification.
