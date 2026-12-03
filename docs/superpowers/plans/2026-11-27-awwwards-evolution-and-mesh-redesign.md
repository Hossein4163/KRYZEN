# K.R.Y.Z.E.N — Awwwards System Evolution & 3D Neural Mesh Redesign Plan

> **For agentic workers:** Execute task-by-task following `awwwards-animations`, `cinematic-gsap-lenis-motion-system`, `kinetic-typography`, `motion-art-direction`, `frontend-design`, `optimize-web-animations`, `threejs-webgl-craft`, `threejs-shaders`, and `threejs-performance`.

**Goal:** Elevate K.R.Y.Z.E.N across both the Mission Control HUD (`/`) and the Scroll Showcase (`/showcase`) to true Awwwards-tier visual & motion craft while completely redesigning the 3D Neuron Somas, Cortical Stage Hubs, Axonal Conduit Shaders, and Cortical Brain Surface in `brain3d.js`, `mesh3d.js`, and `showcase.js`.

**Motion Language Spec (`motion-art-direction` — Calm-Sharp / Precision Instrument):**
- **Easing family:** `cubic-bezier(0.22, 1, 0.36, 1)` (CSS) / `power3.out` & `power4.out` (GSAP).
- **Timing unit:** `0.22s` micro-interactions, `0.45s` UI transitions, `0.85s` editorial typography reveals.
- **Hierarchy:** Primary = 3D Brain Connectome & Hero Display Typography; Secondary = Telemetry HUD & Inspector Panels; Ambient = subtle cortical pulse & synaptic cloud (paused automatically offscreen / `document.hidden` / `prefers-reduced-motion`).

---

### Task 1: Next-Gen 3D Neural Mesh Shaders & Organic Soma Sculpting (`agent/jarvis/ui/brain3d.js`)
**Files:**
- Modify: `agent/jarvis/ui/brain3d.js`
**Deliverables:**
- Upgrade `createCorticalCortexMaterial()` with deeper anatomical sulcal contrast, micro-vascular neural circuit veins in GLSL, crisper studio specular + Fresnel rim, and brighter localized cortical lobe firing cascades.
- Export `createAxonalConduitMaterial(options)` — custom GLSL `ShaderMaterial` for `TubeGeometry` axonal & dendritic pathways with traveling bioluminescent action-potential waves along `vUv.x`, boosting speed & white-hot core when `uActive` is high.
- Export `createNeuronSomaMaterial(options)` — translucent smoked-obsidian glass + inner crimson Fresnel plasma shader for smooth organic Neuron Somas (replacing jagged low-poly rocks).
- Export `createSynapticHaloRingMaterial(options)` — crisp additive gradient energy ring shader for active firing neurons and cortical stage hubs.

### Task 2: Redesign 3D Brain Mesh Assemblies in `mesh3d.js` & `showcase.js`
**Files:**
- Modify: `agent/jarvis/ui/mesh3d.js`
- Modify: `agent/jarvis/ui/showcase.js`
**Deliverables:**
- In `mesh3d.js` (`mountSpatialMesh3D` & `mountHomeHero3D`):
  - Replace jagged black octahedron/icosahedron agent & stage rocks with **organic translucent obsidian Neuron Somas** (`IcosahedronGeometry(0.24, 2)` glass shell + glowing inner synaptic plasma nucleus + sculpted dendritic receptor halo + micro-synapse satellites) and **cortical surface tangent stage beacons**.
  - Replace flat grey `MeshBasicMaterial` conduit tubes with `createAxonalConduitMaterial` animated shader tubes so every pathway pulses organically with action potentials, accelerating & blazing crimson-white when `active` or `hovered` or `selected`.
  - Keep zero cluttering text boxes over the brain; keep `#mesh3dTooltip` + `.mesh3d-hud` crisp.
- In `showcase.js` (`KryzenScrollWorld`):
  - Upgrade Chapter 3 Swarm beacons to the smooth translucent **Neuron Soma** aesthetic + `createAxonalConduitMaterial` glowing cortical spine + keep Chapter 1 hero beacons positioned cleanly away from the left headline (`"Surgical Autonomy From Zero To Shipped."`).
  - Add a **kinetic entrance curtain** & **"Fire Neural Cascade"** interactive trigger in Chapter 2/1, masked line/word reveals (`kinetic-typography` + `masked-reveal`), and crisp `ScrollTrigger` parallax without lag.

### Task 3: Awwwards Editorial & Motion Evolution (`index.html`, `crimson-obsidian.css`, `dashboard.js`, `showcase.html`, `showcase.css`, `mesh.css`)
**Files:**
- Modify: `agent/jarvis/ui/dashboard.js`, `agent/jarvis/ui/crimson-obsidian.css`, `agent/jarvis/ui/mesh.css`, `agent/jarvis/showcase.html`, `agent/jarvis/ui/showcase.css`
**Deliverables:**
- Clean Markdown stripping (`**` removal) in `dashboard.js` hero summary (`cleanMarkdownCopy`), refined editorial typography & spacing rhythm, and crisp Obsidian & Crimson hairline architecture in `crimson-obsidian.css` & `mesh.css`.
- Add Awwwards curtain reveal + `"Fire Neural Cascade"` interactive control + refined `ScrollTrigger` chapter progression in `showcase.html` / `showcase.css` / `showcase.js`, maintaining full `prefers-reduced-motion` and zero `overflowX`.

### Task 4: Logs, Tests & Full Visual + QA Verification
**Files:**
- Modify: `DEVLOG.md`, `TODOLOG.md`, `agent/jarvis/tests/test_server.py`
**Verify:**
- Syntax checks (`node --check`), full `unittest` (`158+` tests), full `run_browser_qa.py` (`172` checks), and headless Chromium + SwiftShader WebGL visual screenshot inspection across `/`, `Mesh 3D` (idle & active working state), and `/showcase`.
