# K.R.Y.Z.E.N — Obsidian Crimson Design System (`DESIGN_SYSTEM.md`)

> Authoritative visual, typographic, spatial, and 3D motion contract for K.R.Y.Z.E.N Mission Control (`/`) and the 3D Scroll Showcase (`/showcase`).

---

## 1. Aesthetic Thesis
**Surgical Obsidian Precision meets Kinetic Crimson Telemetry.**
K.R.Y.Z.E.N is an autonomous multi-agent engineering instrument. Its surfaces sit in deep obsidian darkness so live crimson telemetry signals, 3D WebGL spatial structures, and crisp typographic hierarchies command immediate attention without generic SaaS neon bloat or lavender/cyan clutter.

---

## 2. Color System (Obsidian Black & Crimson Red)

| Semantic Token | Hex / Value | Role |
|---|---|---|
| `--color-void` | `#050507` | Deepest canvas / 3D WebGL sky & sunken wells |
| `--color-bg` | `#08080b` | Primary application surface |
| `--color-sunken` | `#0b0b0f` | Sidebars, headers, terminal wells |
| `--color-surface` | `#121216` | Elevated panels, cards, inspector drawers |
| `--color-surface-hi` | `#191920` | Interactive hover surfaces, raised dialogs |
| `--color-text` | `#f5f2f2` | Primary high-contrast off-white ink |
| `--soft` | `#cbc5c8` | Secondary readable copy |
| `--muted` | `#8e878b` | Captions, metadata, timestamps |
| `--rule` | `rgba(255, 255, 255, 0.09)` | Hairline structural dividers |
| `--rule-soft` | `rgba(255, 255, 255, 0.05)` | Subtle internal row rules |
| `--color-divider` | `rgba(230, 0, 0, 0.28)` | Crimson architectural seams & active borders |
| `--color-accent` | `#e60000` | Primary Crimson Red action & telemetry pulse |
| `--accent-bright` | `#ff2a2a` | Hover highlights, active laser traces, 3D emissive peak |
| `--accent-text` | `#ff4d4d` | Accessible crimson text on dark obsidian (AA+) |
| `--accent-soft` | `rgba(230, 0, 0, 0.14)` | Active selection wash |
| `--accent-glow` | `rgba(230, 0, 0, 0.35)` | Restrained focal bloom / border glow |
| `--ok` | `#e8e4e6` | Completed / nominal monochrome crisp state (or `#34d399` strictly for pass badges) |
| `--warn` | `#ff9e44` | Stage gate hold / budget warning |
| `--bad` | `#ff3b3b` | Failure / stop / destructive action |

---

## 3. Typography Scale & Families
- **Display & Headings**: `"Archivo"`, `"Vazirmatn"`, system-ui, sans-serif (`800` / `700` weight, tight tracking `-0.03em` to `-0.04em`).
- **UI & Body**: `"Inter"`, `"Vazirmatn"`, system-ui, sans-serif (`400` / `500` / `600`).
- **Telemetry & Code**: `"JetBrains Mono"`, ui-monospace, monospace (`font-variant-numeric: tabular-nums`).
- **Showcase Scale**:
  - Hero Display: `clamp(3rem, 7.5vw, 7.25rem)`, line-height `0.94`
  - Chapter Heading: `clamp(2rem, 4.2vw, 4rem)`, line-height `1.04`
  - Body Lead: `clamp(1rem, 1.25vw, 1.2rem)`, line-height `1.65`, max-width `62ch`

---

## 4. Spacing Grid & Geometry
- Strict **4px / 8px** spatial rhythm (`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`).
- **Architectural Radii**: Sharp machined edges (`2px`–`6px` on interactive controls, `8px` on elevated cards/dialogs) — consistent across every workspace, eliminating conflicting `0px` vs `12px` `!important` overrides.
- **Equal Edge Gutters**: Consistent `--workspace-gutter: clamp(20px, 4vw, 56px)` across Home, Bots, Trace, and Showcase.

---

## 5. Motion & 3D WebGL System
- **Single Smooth-Scroll Engine**: `Lenis` (`lerp: 0.085`, `smoothWheel: true`) synchronized exclusively to `gsap.ticker` and `ScrollTrigger.update` (`gsap.ticker.lagSmoothing(0)`). Never mix with Locomotive Scroll.
- **Easing Tokens**: `power3.out`, `power4.out`, `expo.out` for editorial reveals (`0.75s`–`1.1s`), `0.3s`–`0.45s` for magnetic pointer responses (`gsap.quickTo`).
- **GPU Compositing Only**: Animate strictly `transform`, `opacity`, and short-lived `clip-path`. Never animate layout geometry during scroll.
- **Three.js Guardrails**:
  - `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.15`, `outputColorSpace = THREE.SRGBColorSpace`.
  - DPR clamped to `Math.min(window.devicePixelRatio || 1, 1.75)` (desktop) / `1.35` (mobile).
  - Frame-rate independent `dt = Math.min(clock.getDelta(), 1 / 30)` with `THREE.MathUtils.damp`.
  - Pause render loop on `document.hidden` or offscreen (`IntersectionObserver`).
  - Handle `webglcontextlost`, provide static fallback poster, and disable heavy loops under `@media (prefers-reduced-motion: reduce)`.
  - Dispose all geometries, materials, textures, observers, and renderers on teardown.
