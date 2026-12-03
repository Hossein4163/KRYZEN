# K.R.Y.Z.E.N — Engineering Decision & Activity Log (`DEVLOG.md`)

---

## 2026-11-27 — Phase 7: Awwwards System Evolution & Next-Gen Mesh Redesign

### Architectural & Visual Changes
1. **Next-Gen 3D Connectome Shader Suite (`agent/jarvis/ui/brain3d.js`)**:
   - Enhanced `createCorticalCortexMaterial` with procedural micro-vascular neural circuit veins tracing deep cortical folds (`vFoldDepth`) and sharper obsidian-glass specular rim highlights.
   - Exported three custom GLSL `ShaderMaterial` factories: `createNeuronSomaMaterial` (translucent smoked-obsidian glass sphere with inner volumetric Fresnel plasma nucleus & dendritic membrane ripples), `createAxonalConduitMaterial` (streaming bioluminescent action-potential packets along `TubeGeometry` `vUv.x`), and `createSynapticHaloRingMaterial` (additive harmonic angular/radial receptor waves).
2. **Next-Gen 3D Meshes (`agent/jarvis/ui/mesh3d.js`)**:
   - Replaced flat low-poly crystals/octahedrons and `MeshBasicMaterial` grey conduits in `mountHomeHero3D` and `mountSpatialMesh3D` with smooth `IcosahedronGeometry(..., 2)` Neuron Soma glass orbs, plasma inner nuclei, `createSynapticHaloRingMaterial` stage/agent halos, and `createAxonalConduitMaterial` axonal pathways animated with zero per-frame allocations.
3. **Showcase Awwwards Choreography (`agent/jarvis/showcase.html`, `ui/showcase.css`, `ui/showcase.js`)**:
   - Upgraded `KryzenScrollWorld` spine, orbital rings, and swarm constellation to `createNeuronSomaMaterial`, `createAxonalConduitMaterial`, and `createSynapticHaloRingMaterial`.
   - Fixed Chapter 01 desktop headline clearance by shifting/dimming Ch01 swarm somas clear of `"Surgical Autonomy From Zero To Shipped."`.
   - Added a fast GPU-composited `#scPreloader` obsidian curtain reveal (bypassed under `prefers-reduced-motion`, 640ms failsafe), interactive `#scCascadeBtn` (`Fire Neural Cascade`) wired to `triggerNeuralCascade()`, and stripped `backdrop-filter` blur from showcase cards/buttons/tooltips.
4. **Mission Control Typographic, Motion & 2D Mesh Polish (`dashboard.js`, `crimson-obsidian.css`, `mesh.css`)**:
   - Added `cleanEditorialCopy()` in `dashboard.js` so `projectSpotlight()` renders clean editorial copy instead of raw Markdown tokens (`**`, `` ` ``, `#`).
   - Standardized button, pill, and card transitions across `crimson-obsidian.css` under `--ease-editorial: cubic-bezier(0.22, 1, 0.36, 1)` with `scale(0.98)` active feedback and refined scrim contrast while keeping zero heavy `backdrop-filter` / `filter: blur()` lag.
   - Harmonized `mesh.css` 2D SVG cards/routes/minimap with the Crimson & Obsidian Connectome palette while preserving all `test_milestone4.py` selectors and `.jr-agent-drawer.hidden`.

---

## 2026-11-26 / 2026-11-27 — 3D Brain Neural Network (Connectome) & Zero-Lag Performance Pass

### Architectural & Visual Changes
1. **Shared 3D Brain Connectome Engine (`agent/jarvis/ui/brain3d.js`)**:
   - Implemented procedural anatomical cerebral hemispheres (`sculptCorticalHemisphereGeometry`) with medial longitudinal fissure, frontal/occipital poles, temporal lobes, Sylvian contour, and multi-octave 3D gyri/sulci displacement (`aFoldDepth`), plus striated `sculptCerebellumGeometry` and `sculptBrainstemGeometry`.
   - Authored custom GLSL `ShaderMaterial`s: `createCorticalCortexMaterial` (obsidian glass/titanium gyri specular, Fresnel crimson rim, deep sulcal sub-surface luminescence, spherical cortical shockwaves, and active lobe firing surges via `uActivePos`/`uActiveStrength`), single-draw-call `createAxonalTractSystem` (corpus callosum, thalamocortical, and association fiber bundles with animated action-potential spikes), and single-draw-call `createSynapticCloudPoints`.
   - Added `computeBrainStagePositions` (8 stages mapped anatomically from Thalamus/Prefrontal -> Cerebellum) and `computeBrainAgentPosition`.
2. **Home 3D & Agent Mesh 3D (`agent/jarvis/ui/mesh3d.js`)**:
   - Replaced icosahedron/reactor primitives in `mountHomeHero3D` and `mountSpatialMesh3D` with `createBrainCoreAssembly`.
   - Removed permanently floating rectangular stage/agent sprite boxes from the 3D Brain per user feedback; kept `#mesh3dTooltip` on hover and added active-only neural surge animations (dual orthogonal synaptic surge rings, automatic thalamocortical/dendritic action-potential packet cascades, and localized cortical lobe firing waves when agents are running).
   - Replaced deprecated `THREE.Clock` with `THREE.Timer`, throttled pointer raycasting to 1x per animation frame, capped DPR at `1.5`, and suspended `OrbitControls.enableDamping` during programmatic camera glides.
3. **Standalone 3D Scroll Showcase (`agent/jarvis/ui/showcase.js`, `showcase.html`, `showcase.css`)**:
   - Upgraded `KryzenScrollWorld` to the 3D Brain Connectome across all 5 chapters (cortical stage hubs, neuron soma beacons with merged dendritic tethers, and elongated cranial containment cage) with `THREE.Timer` and `white-space: nowrap` on `.sc-metric dd`.
4. **Lag, Design & Animation Conflict Elimination (`crimson-obsidian.css`, `app.js`, `dashboard.js`)**:
   - Removed 3 full-screen `filter: blur(68px)` animated orbs (`kzOrbDriftA/B/C`), `backdrop-filter: blur(26px)` across 35+ nested panels/cards, infinite `kzMeniscusSweep` sweeps, plastic `.kz-drop-orb` blobs, and `pointerover` DOM ripple spam (`initLiquidWaterRipples` / `initLiquidGlassTracker`).
   - Removed competing GSAP/Lenis workspace-transition loops inside `app.js` and stopped redundant 4s polling `heroController.resize()` calls in `dashboard.js`.

---

## 2026-11-25 — Ground-Up Logic Repair, Obsidian Crimson Design System & 3D Awwwards Architecture

### Audit Findings
1. **Fragmented Theme & Lavender Override**:
   - `agent/jarvis/ui/workspace.css` overwrote `ui/modernist.css` with `#17171b` and lavender (`#7360b9`).
   - `agent/jarvis/control.py` defaulted `UI_DEFAULTS["accent"]` to `#22d3ee`.
   - `agent/jarvis/index.html` contained inline colors (`#201f26`, `#0066FF`, `#7360b9`) and conflicting `!important` border-radius rules.
2. **Broken Bots & Bridge Tracking**:
   - `agent/jarvis/ui/bots.js` rendered `#editBotBtn`, `#deleteBotBtn`, `#checkComputerStatusBtn`, `#addRoutineBtn`, `.run-routine-btn` with zero event listeners in `attachEvents()`.
   - `agent/jarvis/bots.py` and `agent/bridge/pc_bridge.py` omitted `bot_id`/`agent` job metadata from `JOBS`, leaving `list_bots()` and `get_bot_computer()` unable to report live `running` state or recent jobs.
   - `bots.py` lacked routine trigger (`run_routine`) and removal (`delete_routine`) endpoints.
3. **Broken UI Handlers & Mesh Logic**:
   - `agent/jarvis/index.html` `openFile()` queried non-existent `.tabs [data-pane="pFiles"]` instead of `.inspector-tabs [data-pane="pFiles"]`.
   - Duplicate event bindings in `index.html` caused `#btnToggleAddRef` to toggle `#addRefForm` twice (opening & closing immediately) and double-fired `.slash-btn` and test handlers.
   - `agent/jarvis/assets/journey.js` `#jrModelSwap` only showed a toast without persisting via `/api/mesh/save`, and `resetRun()` referenced missing `n.callsEl` instead of `n.metricEl`.
   - `agent/jarvis/studio.js` and `agent/jarvis/ui/palette.js` omitted `'bots'` from mode restoration and command palette views.
   - `agent/jarvis/ui/mesh.css` dropped `.jr-agent-drawer.hidden` expected by `test_milestone4.py`.

### Architectural Decisions
- **Dual Delivery (Approach A + Approach B)**:
  - `/` (`index.html`) remains the full K.R.Y.Z.E.N Mission Control workspace (preserving all existing APIs, DOM invariants, and browser QA tests), unified under the **Obsidian Black & Crimson Red** design system (`DESIGN_SYSTEM.md` + `ui/crimson-obsidian.css`), featuring an embedded **Three.js 3D Neural Core** in Home and a **3D Spatial Mesh** mode toggleable inside the Agent Mesh stage (`2D Telemetry` / `3D Spatial`), powered by local vendored `three`, `gsap`, and `lenis` in `agent/jarvis/assets/vendor/`.
  - `/showcase` (`showcase.html` + `ui/showcase.js` + `ui/showcase.css`) serves the dedicated **Awwwards-grade 3D Scroll-Storytelling Experience** with one persistent Three.js world synchronized via Lenis + GSAP ScrollTrigger across 5 authored chapters, live `/api/config` & `/api/bots` telemetry integration, kinetic split-text typography, custom desktop cursor, and full `prefers-reduced-motion` / WebGL fallbacks.
- **Zero External CDN Runtime Dependencies**: Vendored `three@0.187.0`, `gsap@3.15.1`, and `lenis@1.3.28` locally in `agent/jarvis/assets/vendor/` so offline, Bubblewrap, and headless browser QA work reliably.

### Implementation & Verification Summary (2026-11-25)
- **Backend & Bridge Repairs**: `pc_bridge.py` (`meta` / `bot_id` / `agent` propagation), `codetools.py` (`agy` empty-slug workspace fallback & metadata), `bots.py` (`run_bot` normalized `ok`, `delete_routine`, `run_routine`, live `get_bot_computer` diagnostics), `control.py` (`#e60000` default & legacy `#22d3ee`/`#7360b9` migration), `server.py` (`/showcase`, `/landing`, `.mjs` MIME, `/api/bots/routine/run`, `/api/bots/routine/delete`), and `engine.py` (`_read_agy_stream` / `_agy_text` structured error handling).
- **Approach A (Unified `/` Mission Control)**: `ui/crimson-obsidian.css` (unified Obsidian `#050507`/`#08080b`/`#121216` & Crimson `#e60000`/`#ff2a2a` tokens while preserving `browser_layout.js` transparency/SVG assertions), `ui/mesh3d.js` (`mountHomeHero3D` + `mountSpatialMesh3D`), `ui/mesh.css` (restored `.jr-agent-drawer.hidden` + Obsidian Crimson styling), `assets/journey.js` (`#jrModelSwap` `/api/mesh/save` persistence + `resetRun` fix + 3D state/step CustomEvents), `ui/bots.js` (wired Edit/Delete/Computer/Routines + live polling), `studio.js` (`bots` mode restore), `ui/palette.js`, `ui/dashboard.js`, `ui/app.js`, and `index.html` (`openFile()` selector fix, deduplicated event listeners, Crimson swatches, `3D Showcase ↗`, `2D Telemetry | 3D Spatial` switch).
- **Approach B (Standalone 3D Scroll-World Showcase)**: `showcase.html`, `ui/showcase.css`, `ui/showcase.js` (persistent Three.js WebGL world + Lenis + GSAP ScrollTrigger across 5 chapters, live `/api/config` & `/api/bots` hydration, reduced-motion & WebGL fallbacks).
- **Verified Results**:
  - `PYTHONPATH=agent/jarvis/tests python3 -m unittest discover -s agent/jarvis/tests -v`: **158 tests ran, 0 failures** (`OK (skipped=1)`, PIL optional skip).
  - `PATH="/home/kryazzy/.local/share/mise/installs/node/26.8.2/bin:$PATH" python3 agent/jarvis/tests/run_browser_qa.py`: **All 172 browser QA checks passed** (`layout` 390x844/768x1024/1440x900, `panel_resize`, `editor`, `checks`, `execution`, `capabilities`, `workspace` 320x760/1440x900, `PWA`, `PWA offline fallback`).
  - Playwright + SwiftShader WebGL QA (`verify_3d_visual.mjs`): `HOME_DESKTOP`, `MESH_3D`, `MESH_BACK_2D`, `BOTS_VIEW`, `HOME_MOBILE`, `SHOWCASE_HERO`, `SHOWCASE_SWARM_OPACITY`, `SHOWCASE-TABLET`, `SHOWCASE-MOBILE`, `SHOWCASE-REDUCED` all passed (`ALL_3D_BROWSER_CHECKS_PASSED`, zero console/page/network errors, `overflowX: 0`). Visual screenshots inspected cleanly.
