# K.R.Y.Z.E.N 3D Brain Neural Network (Connectome) Implementation Plan

> **For agentic workers:** Execute task-by-task with strict VRAM disposal, `ACESFilmicToneMapping`, DPR clamping, `prefers-reduced-motion` support, and live headless Chromium + SwiftShader visual verification.

**Goal:** Transform every 3D visualization in K.R.Y.Z.E.N (`mountHomeHero3D` + `mountSpatialMesh3D` in `agent/jarvis/ui/mesh3d.js`, and `KryzenScrollWorld` in `agent/jarvis/ui/showcase.js`) from geometric icosahedron/reactor primitives into an anatomical, Awwwards-grade **3D Brain Neural Network (Obsidian & Crimson Connectome)** with sculpted cortical hemispheres, gyri/sulci GLSL surface shaders, corpus callosum bridges, white-matter axonal pathways, traveling action-potential impulses, and interactive neuron somas.

**Architecture:** Extract shared procedural brain anatomy, GLSL shaders (cortical gyri/sulci Fresnel + synaptic wave shader, single-draw-call white-matter axonal fiber pulse shader, GPU cortical neuron point-cloud shader), and anatomical coordinate helpers into a cohesive ES module `agent/jarvis/ui/brain3d.js`. Then wire `mesh3d.js` (`mountHomeHero3D`, `mountSpatialMesh3D`) and `showcase.js` (`KryzenScrollWorld`) to consume `brain3d.js` while preserving 100% of existing public APIs, DOM selectors, event contracts, and QA invariants.

**Tech Stack:** Vanilla ES Modules, Three.js `0.187.0` + `OrbitControls`, GSAP `3.15.1` + `ScrollTrigger`, Lenis `1.3.28` (strictly vendored in `agent/jarvis/assets/vendor/`).

**Spec:** `DESIGN_SYSTEM.md`

---

## Global Constraints
- Zero external CDN runtime dependencies (import strictly from `/assets/vendor/`).
- Preserve all public exports and method signatures in `agent/jarvis/ui/mesh3d.js` (`createDefaultMeshTopology`, `normalizeMeshState`, `createStageLabelTexture`, `disposeObjectTree`, `createFresnelNucleusMaterial`, `createLiquidRippleFloorMaterial`, `mountHomeHero3D`, `mountSpatialMesh3D`) and `agent/jarvis/ui/showcase.js` (`PIPELINE_STAGES`, `DEFAULT_AGENTS`, `DEFAULT_BOTS`, `KryzenScrollWorld`, `bootstrapShowcase`).
- Preserve all 2D SVG Mesh (`agent/jarvis/assets/journey.js`) and QA DOM invariants (`#homeHero3dStage`, `#mesh3dHost`, `#mesh3dTooltip`, `.mesh3d-hud`, `#showcaseCanvas`, `#swarmTooltip`).
- Maintain Obsidian Black (`#050507`–`#121216`) + Crimson Red (`#E60000` / `#FF2A2A` / `#FF4D4D`) palette and `ACESFilmicToneMapping`.
- Enforce strict performance guardrails: clamped DPR (`<= 2` desktop, `<= 1.35` mobile), merged `BufferGeometry` / `InstancedMesh` / `Points` shaders (low draw calls), zero per-frame object allocations in render loops, visibility/IntersectionObserver pause, `prefers-reduced-motion` static snapshots, and complete GPU disposal (`disposeObjectTree`).
- Every new function/class must have complete JSDoc documentation, and `agent/jarvis/ui/README.md` plus root project logs (`DEVLOG.md`, `TODOLOG.md`, `UNDONELOG.md`) must stay synchronized.

---

### Task 1: Shared 3D Brain Connectome Geometry & GLSL Shaders (`agent/jarvis/ui/brain3d.js`)
**Files:**
- Create: `agent/jarvis/ui/brain3d.js`
- Verify: `node --check agent/jarvis/ui/brain3d.js`

**Deliverables:**
- `sculptCorticalHemisphereGeometry(side, detail)` — Procedural anatomical cerebral hemisphere geometry (`-1` left, `+1` right) with frontal/occipital elongation, temporal lobe bulge, Sylvian indentation, longitudinal fissure flat medial face, and multi-octave gyri/sulci cortical ridge displacement + vertex attributes (`aFoldDepth`, `aSide`).
- `sculptCerebellumGeometry(detail)` — Two striated posterior-inferior cerebellar lobes with horizontal folia ridges.
- `createCorticalCortexMaterial(options)` — Custom GLSL `ShaderMaterial` rendering obsidian sulci crevices, specular titanium-obsidian gyri ridges, Fresnel crimson silhouette glow, subtle neural lattice veins, and expanding cortical shockwave pulses (`uPulseOrigin`, `uPulseAge`, `uEnergy`).
- `createAxonalTractSystem(anchors, options)` — Generates curved `CatmullRomCurve3` white-matter fiber bundles (corpus callosum left-right bridges, thalamocortical tracts, and cortico-cortical association arcs) merged into a single `BufferGeometry` with `aFiberProgress`, `aFiberSeed`, and `aFiberIntensity` attributes + custom GLSL `ShaderMaterial` animating bright crimson/white action-potential impulses in 1 draw call.
- `createSynapticCloudPoints(hemispherePoints, count)` — Single `THREE.Points` GPU shader cloud of pulsing synaptic junctions along cortical gyri and deep thalamus.
- `computeBrainStagePositions(stages)` — Maps the 8 K.R.Y.Z.E.N stages (`Start` -> `Grow`) onto meaningful anatomical cortical regions (Thalamus/Prefrontal -> Dorsolateral -> Parietal -> Motor -> Temporal -> Occipital -> Cerebellar).
- `computeBrainAgentPosition(stagePos, slotIdx, siblingCount)` — Places specialist neuron somas cleanly in radial cortical columns outside their host lobe without overlap.

### Task 2: Upgrade `mountHomeHero3D` & `mountSpatialMesh3D` (`agent/jarvis/ui/mesh3d.js`)
**Files:**
- Modify: `agent/jarvis/ui/mesh3d.js`
- Modify: `agent/jarvis/index.html` (only if subtle badge/label copy like `3D Neural Core` / `3D Brain Mesh` warrants alignment; keep all IDs intact)
- Verify: `node --check agent/jarvis/ui/mesh3d.js`

**Deliverables:**
- `mountHomeHero3D(container)`:
  - Replace icosahedron/gyroscope assembly with an asymmetric 3D Brain Connectome sculpture (Left & Right Obsidian Cortical Hemispheres, Cerebellum, Corpus Callosum & White-Matter Axonal Fiber Network with traveling GLSL action potentials, 600-point cortical synaptic cloud, glowing Thalamic Core, 14 orbiting Neuron Soma satellites with dendritic links, and subtle obsidian-crimson cortical floor halo).
- `mountSpatialMesh3D(container, getState, onSelect)`:
  - Replace reactor spire + helical monoliths with the interactive **3D Brain Connectome**:
    - Semi-translucent sculpted Left & Right Cortical Hemispheres + Cerebellum + glowing Thalamic Orchestrator Nucleus + dense internal white-matter axonal web.
    - 8 anatomical Cortical Stage Hubs (`Start`..`Grow`) with crisp 2x Retina-DPI HUD badges (`01 START` .. `08 GROW`).
    - 14 interactive **Neuron Soma** nodes (beveled obsidian-crimson soma + glowing synaptic core + dendritic halo ring + `384x112` status badge + generous raycast hit sphere).
    - Curved `CatmullRomCurve3` axonal spine + thalamocortical + stage-to-neuron dendritic conduits with traveling action-potential packets (`pulseEdge` also triggers cortical surface wave on `corticalMat.uniforms.uPulseOrigin`).
    - Updated tactical camera presets (`Orbital`, `Cortex`, `Thalamus`, `Axial Top`) and stage focus targeting.

### Task 3: Upgrade `/showcase` Persistent 3D World (`agent/jarvis/ui/showcase.js`)
**Files:**
- Modify: `agent/jarvis/ui/showcase.js`
- Modify: `agent/jarvis/showcase.html` (check subtitle/copy consistency if needed; preserve all IDs/selectors)
- Verify: `node --check agent/jarvis/ui/showcase.js`

**Deliverables:**
- Replace `buildNeuralCore`, `buildPipelineSpine`, `buildSwarmConstellation`, and `buildContainmentCage` in `KryzenScrollWorld` with the 3D Brain Connectome architecture from `brain3d.js`:
  - **Ch 01**: Sculpted 3D Obsidian-Crimson Brain + glowing thalamus + white-matter axonal impulses + synaptic cloud.
  - **Ch 02**: Cortical 0→100 pipeline spline curving through the 8 anatomical brain regions with action-potential packets.
  - **Ch 03**: 14 Specialists + 6 Autonomous Bots rendered as interactive Neuron Soma beacons around the cortical lobes with dendritic tethers and raycast hover/click inspection.
  - **Ch 04**: Cranial/Meningeal Bubblewrap & Obscura V8 containment lattice cleanly enveloping the 3D brain silhouette with animated scanlines.
  - **Ch 05**: Full harmonized Brain Connectome + Swarm constellation overview.

### Task 4: Documentation, Unit Tests & Comprehensive Browser/Visual Verification
**Files:**
- Modify: `agent/jarvis/ui/README.md`, `DEVLOG.md`, `TODOLOG.md`, `UNDONELOG.md`
- Create/Update: `agent/jarvis/tests/test_brain3d.py` (or extend `test_server.py` / `test_milestone4.py` for `/ui/brain3d.js` serving & exports)
- Verify:
  1. `PYTHONPATH=agent/jarvis/tests python3 -m unittest discover -s agent/jarvis/tests -v`
  2. `PATH="/home/kryazzy/.local/share/mise/installs/node/26.8.2/bin:$PATH" python3 agent/jarvis/tests/run_browser_qa.py`
  3. Playwright + SwiftShader headless visual & DOM verification across Home 3D, Agent Mesh 3D (plus camera presets, node hover/click, pulse burst, mobile viewport), and `/showcase` (5 chapters + reduced-motion), saving screenshots and visually inspecting them via `read_file`!
