# K.R.Y.Z.E.N — Obsidian Crimson Design System (`DESIGN_SYSTEM.md`)

> Authoritative visual, typographic, spatial, and 3D motion contract for K.R.Y.Z.E.N Mission Control (`/`) and the 3D Scroll Showcase (`/showcase`).

---

## 1. Aesthetic Thesis
**Surgical Obsidian Precision meets Kinetic Crimson Telemetry.**
K.R.Y.Z.E.N is an autonomous multi-agent engineering instrument. Its surfaces sit in deep obsidian darkness so live crimson telemetry signals, 3D WebGL Neural Connectome structures, and crisp typographic hierarchies command immediate attention without generic SaaS neon bloat or lavender/cyan clutter.

---

## 2. Color System (Obsidian Black & Crimson Red)

| Semantic Token | Hex / Value | Role |
|---|---|---|
| `--color-void` | `#050507` | Deepest canvas / 3D WebGL sky & sunken wells |
| `--color-bg` | `#08080b` | Primary application surface |
| `--color-sunken` | `#0b0b0f` | Sidebars, headers, terminal wells (`--bg-obsidian`) |
| `--color-surface` | `#121216` | Elevated panels, cards, inspector drawers |
| `--color-surface-hi` | `#191920` | Interactive hover surfaces, raised dialogs |
| `--color-text` | `#f5f2f2` | Primary high-contrast off-white ink |
| `--soft` | `#cbc5c8` | Secondary readable copy |
| `--muted` | `#8e878b` | Captions, metadata, timestamps |
| `--rule` | `rgba(255, 255, 255, 0.08)` | Hairline structural dividers |
| `--rule-soft` | `rgba(255, 255, 255, 0.05)` | Subtle internal row rules |
| `--color-divider` / `--crimson-border` | `rgba(255, 42, 42, 0.22)` | Crimson architectural seams & active borders |
| `--crimson-border-strong` | `rgba(255, 42, 42, 0.42)` | Focused panel outlines & active telemetry frames |
| `--color-accent` | `#e60000` | Primary Crimson Red action & telemetry pulse |
| `--accent-bright` | `#ff2a2a` | Hover highlights, active laser traces, 3D emissive peak |
| `--accent-text` | `#ff4d4d` | Accessible crimson text on dark obsidian (AA+) |
| `--accent-soft` | `rgba(230, 0, 0, 0.14)` | Active selection wash |
| `--accent-glow` | `rgba(230, 0, 0, 0.35)` | Restrained focal bloom / border glow |
| `--ok` / `--ok-badge` | `#e8e4e6` / `#34d399` | Nominal monochrome state / strictly pass badges |
| `--warn` | `#ff9e44` | Stage gate hold / budget warning |
| `--bad` | `#ff3b3b` | Failure / stop / destructive action |

---

## 3. Typography Scale & Families
- **Display & Headings**: `"Archivo"`, `"Vazirmatn"`, system-ui, sans-serif (`800` / `700` weight, tight tracking `-0.03em` to `-0.04em`).
- **UI & Body**: `"Inter"`, `"Vazirmatn"`, system-ui, -apple-system, sans-serif (`400` / `500` / `600`).
- **Telemetry & Code**: `"JetBrains Mono"`, ui-monospace, SFMono-Regular, Menlo, monospace (`font-variant-numeric: tabular-nums`).
- **Showcase Scale**:
  - Hero Display: `clamp(3rem, 7.5vw, 7.25rem)`, line-height `0.94`
  - Chapter Heading: `clamp(2rem, 4.2vw, 4rem)`, line-height `1.04`
  - Body Lead: `clamp(1rem, 1.25vw, 1.2rem)`, line-height `1.65`, max-width `62ch`

---

## 4. Spacing Grid, Geometry & Performance Hygiene
- Strict **4px / 8px** spatial rhythm (`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`).
- **Architectural Radii**: Machined edges (`--kz-radius: 6px` on cards/panels, consistent across Home, Mesh, Bots, Trace, and Showcase).
- **Equal Edge Gutters**: Consistent `--workspace-gutter: clamp(16px, 3.5vw, 48px)` across Mission Control views.
- **Zero-Lag Surface Rule**: Avoid full-screen `filter: blur(...)` ambient orbs and nested `backdrop-filter` blur stacks on interactive panels; rely on crisp obsidian surface luminance steps and subtle crimson hairline borders.

---

## 5. Motion & 3D WebGL Neural Connectome System
- **Single Smooth-Scroll Engine**: `Lenis` (`lerp: 0.085`, `smoothWheel: true`) on `/showcase`, synchronized exclusively to `gsap.ticker` and `ScrollTrigger.update` (`gsap.ticker.lagSmoothing(0)`). Never mix with Locomotive Scroll or competing workspace transition loops.
- **Easing Tokens**: `--ease-editorial: cubic-bezier(0.22, 1, 0.36, 1)` (`160ms` fast / `240ms` base in CSS), `power3.out` / `power4.out` / `expo.out` for editorial reveals, and `gsap.quickTo` for magnetic pointer responses.
- **GPU Compositing Only**: Animate strictly `transform`, `opacity`, and short-lived `clip-path`. Never animate layout geometry during scroll.
- **Three.js Connectome & Guardrails ([`brain3d.js`](agent/jarvis/ui/brain3d.js), [`mesh3d.js`](agent/jarvis/ui/mesh3d.js))**:
  - Exported GLSL `ShaderMaterial` suite: `createCorticalCortexMaterial`, `createNeuronSomaMaterial`, `createAxonalConduitMaterial`, and `createSynapticHaloRingMaterial` paired with `createAxonalTractSystem` and `createSynapticCloudPoints`.
  - `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.15`, `outputColorSpace = THREE.SRGBColorSpace`.
  - DPR clamped to `Math.min(window.devicePixelRatio || 1, 1.5)` for crisp 60fps performance.
  - Frame-rate independent timing via `THREE.Timer` (with clamped `dt <= 1 / 30` and `THREE.MathUtils.damp`), throttled raycasting (1x per frame), and zero per-frame object allocations in animation loops.
  - Pause render loop on `document.hidden` or offscreen (`IntersectionObserver`), handle `webglcontextlost`, provide `#scFallbackPoster` static SVG reticle fallback, and honor `@media (prefers-reduced-motion: reduce)`.
  - Dispose all geometries, materials, textures, observers, and renderers on teardown.
