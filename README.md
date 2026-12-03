<p align="center">
  <img src="docs/assets/hero.svg" alt="K.R.Y.Z.E.N Neural Core" width="100%">
</p>

<p align="center">
  <strong>Autonomous AI Product Engineering Mesh &amp; 3D Neural Mission Control</strong><br>
  <em>Obsidian Black &amp; Crimson Red precision instrument with zero third-party pip dependencies.</em>
</p>

<p align="center">
  <a href="https://github.com/Hossein4163/KRYZEN/actions"><img src="https://github.com/Hossein4163/KRYZEN/actions/workflows/verify.yml/badge.svg" alt="Verification workflow"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e60000?style=flat-square&labelColor=050507" alt="License"></a>
  <a href="#architecture"><img src="https://img.shields.io/badge/python-3.11%20%7C%203.12%20%7C%203.14%20stdlib-121216?style=flat-square&logo=python&logoColor=f5f2f2&labelColor=050507" alt="Python Version"></a>
  <a href="#pipeline"><img src="https://img.shields.io/badge/agents-14%20specialists-e60000?style=flat-square&labelColor=050507" alt="Agents"></a>
  <a href="#design-system"><img src="https://img.shields.io/badge/design-Obsidian%20Crimson%203D-e60000?style=flat-square&labelColor=050507" alt="Obsidian Crimson 3D"></a>
  <a href="#quickstart"><img src="https://img.shields.io/badge/platform-Arch%20Linux%20%7C%20macOS-121216?style=flat-square&labelColor=050507" alt="Platforms"></a>
  <a href="#models"><img src="https://img.shields.io/badge/models-agy%20%2B%20%2Fv1%2Fmodels-e60000?style=flat-square&labelColor=050507" alt="Antigravity CLI & /v1/models"></a>
</p>

---

## ⚡ What is K.R.Y.Z.E.N?

**K.R.Y.Z.E.N** is a sovereign, local-first autonomous software engineering instrument. It coordinates a team of **14 specialized AI agents** that take any idea from zero to a fully deployed production product inside your own local filesystem.

Built on an **Obsidian Black & Crimson Red** visual architecture ([`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md)), K.R.Y.Z.E.N pairs deterministic 2D Manhattan telemetry routing and 6-facet honeycomb cells with an interactive **3D WebGL Neural Connectome** (`three.js` custom GLSL shaders), real-time microsecond Server-Sent Events (SSE) telemetry, stage gate circuit breakers, and a dedicated 5-chapter 3D scroll showcase at `/showcase`.

<p align="center">
  <img src="docs/assets/screens/10-mesh-3d-connectome.png" alt="K.R.Y.Z.E.N Obsidian Crimson 3D Spatial Neural Mesh" width="100%">
</p>

---

## <a id="design-system"></a>🩸 Obsidian Crimson Design System & 3D Neural Connectome

K.R.Y.Z.E.N delivers a unified dark-instrument interface across two synchronized web experiences (`/` Mission Control and `/showcase` 3D Narrative), backed by locally vendored `three`, `gsap`, and `lenis` in [`agent/jarvis/assets/vendor/`](agent/jarvis/assets/vendor/README.md) with zero external CDN dependencies:

| Surface / Accent | Token | Value | Role |
| :--- | :--- | :--- | :--- |
| **Deep Void** | `--color-void` | `#050507` | WebGL 3D stage, deepest canvas wells |
| **Primary Surface** | `--color-bg` / `--color-surface` | `#08080b` / `#121216` | Mission Control workspace & elevated inspector cards |
| **Crimson Core** | `--color-accent` | `#e60000` | Primary action, telemetry pulse, stage gates |
| **Emissive Peak** | `--accent-bright` / `--accent-text` | `#ff2a2a` / `#ff4d4d` | Active axonal surges, hover highlights, AA+ crimson ink |
| **Typography Ink** | `--color-text` / `--muted` | `#f5f2f2` / `#8e878b` | `Archivo` display headings, `Inter` body, `JetBrains Mono` telemetry |

- **Mission Control (`/`)**: Features an embedded **Home 3D Brain Core** (`mountHomeHero3D`) and a live **2D Telemetry | 3D Spatial** mode switch inside the Agent Mesh (`mountSpatialMesh3D` in [`mesh3d.js`](agent/jarvis/ui/mesh3d.js)).
- **3D Scroll Showcase (`/showcase`)**: Authored 5-chapter `Lenis` + `GSAP ScrollTrigger` + `Three.js` experience ([`showcase.html`](agent/jarvis/showcase.html), [`showcase.js`](agent/jarvis/ui/showcase.js)) hydrated live from `/api/config` and `/api/bots`.
- **Custom GLSL Connectome Shaders ([`brain3d.js`](agent/jarvis/ui/brain3d.js))**: Procedural cortical hemispheres, cerebellum, and brainstem rendered with `createCorticalCortexMaterial`, `createNeuronSomaMaterial`, `createAxonalConduitMaterial`, and `createSynapticHaloRingMaterial` — respecting `prefers-reduced-motion`, offscreen pause, and WebGL context recovery.

---

## ✨ Key Highlights

- **Zero Third-Party Pip Dependencies**: The entire backend engine, SSE stream multiplexer, state machines, and local bridges run purely on standard Python 3 (`http.server`, `urllib`, `sqlite3`, `json`, `subprocess`).
- **Cross-Platform Sandboxing (Arch Linux & macOS)**: Enforces **Bubblewrap (`bwrap`)** namespace isolation on Linux and **Seatbelt (`sandbox-exec`)** SBPL profiles on macOS (`darwin`), protecting `$HOME`, sibling projects, and `_DevPilot` notes while preserving git and toolchain execution.
- **<a id="models"></a>Antigravity CLI (`agy`) & Dynamic `/v1/models`**: Queries live `agy models` (plus any localhost `/v1` bridge configured in `OPENAI_BASE_URL` / `KRYZEN_AGY_BRIDGE_URL`) and serves OpenAI-compatible `GET /v1/models` and `POST /v1/chat/completions` routes.
- **Dual 2D/3D Telemetry Mesh**: Switch seamlessly between 6-facet hexagonal honeycomb cells with Manhattan 90° bus docking and the interactive 3D Brain Connectome.
- **Vibe Studio Telemetry**: Click-to-Prompt refinement, Point-and-Tweak CSS inspector, and deterministic Time Travel checkpoints.
- **Stage Gate Circuit Breakers**: Hold entry to later stages of a project's workflow; gate state persists across reloads and restarts.
- **Obscura Ultralight Browser Automation**: Native integration with [Obscura](https://github.com/h4ckf0r0day/obscura) (~30MB V8 DOM headless browser with stealth TLS impersonation) and `agent-browser` fallback, plus a pure-Python `codetools.search` fallback when `rg` is absent.
- **Isolated Agent Box & Branch-Per-Change**: Sandboxed staging (`.devpilot/isolated/`) and dedicated git branch per change merged upon automated test pass and user approval.
- **Autonomous Persistent Teammates (Rakazo Mesh)**: Dedicated **Bots** workstation with persistent identities, routines, computer sandbox inspection, and isolated vs. shared memory boundaries.

---

## 📐 Honeycomb Cell Anatomy

Each agent in the 2D K.R.Y.Z.E.N telemetry mesh is represented as an elongated **6-Facet Linear Honeycomb Cell** engineered for clear visualization of complex agentic execution pipelines:

<p align="center">
  <img src="docs/assets/screens/09-honeycomb-anatomy.png" alt="Honeycomb Cell 5-Part Anatomy" width="100%">
</p>

| Part | Component | Function |
| :---: | :--- | :--- |
| **01** | **Status Crown** | Displays stage index (`00`..`07`), agent codename, and compute tier badge (`REASONING`, `FAST`, `COMPACT`). |
| **02** | **LED Pulse Core** | Hexagonal live telemetry pulse beacon indicating active execution, idle readiness, or warning states. |
| **03** | **Execution Matrix** | Dynamically tracks call count, execution time, token burn rate, and real-time step counters. |
| **04** | **Facet Counter** | Granular tally of sandboxed tool permits and loaded capability skills bound to the agent. |
| **05** | **Bus Docking Ports** | Dual docking ports (-98px inbound / +98px outbound) connecting orthogonal Manhattan telemetry circuit traces. |

---

## <a id="pipeline"></a>🚀 The 0-to-100 Autonomous Lifecycle

```text
[00 START] ──> [15 DISCOVER] ──> [30 PLAN] ──> [45 DESIGN] ──> [60 BUILD] ──> [75 VERIFY] ──> [90 LAUNCH] ──> [100 GROW]
     │              │               │              │             │              │              │              │
Orchestrator     Research        Planner        Design         Build           QA            DevOps          SEO
               & Reference                    & Tokens      (Full-Stack)   (Obscura/E2E)  & Security     & Marketing
```

1. **Intake & Product Strategy**: Transforms raw user intent into PRDs, user personas, core user journeys, and scoped acceptance criteria (`PRD.md`, `BRIEF.md`).
2. **Research & Benchmarking**: Competitive intelligence, technology stack feasibility analysis, and public API reference audits.
3. **System Architecture & Planning**: Decomposes milestones into atomic tasks ($T_1 \dots T_n$) with explicit dependency graphs and Architecture Decision Records (`ADR`).
4. **Obsidian Crimson Design System**: High-contrast, typography-driven UI styling with responsive layouts and keyboard-operable navigation, stage controls, and chat.
5. **Full-Stack Implementation**: Autonomous code generation, database migrations, clean scaffolding, and test suite execution.
6. **Browser QA & E2E Verification**: Real headless Obscura V8 (~30MB) and Chromium execution checking visual layout, responsiveness, DOM assertions, and regression suites.
7. **Production DevOps & Security**: Multi-stage Docker packaging, systemd service units, OWASP compliance, and zero-downtime cutover.
8. **Growth & Technical SEO**: Dynamic XML sitemaps, OpenGraph cards, JSON-LD Schema.org markup, and technical audit verification.

---

## 🤖 Autonomous Teammates (Rakazo Mesh)

K.R.Y.Z.E.N incorporates persistent AI teammates with durable identities, memory boundaries, routines, and sandboxed computers:

| Teammate | Role | Default Model | Memory Scope | Sandbox Engine |
| :--- | :--- | :--- | :--- | :--- |
| **DevPilot Orchestrator** | Product Lead & Coordinator | `agy/gemini-4-hydrogen-medium` | Shared | Bubblewrap (`bwrap`) / Seatbelt (`sandbox-exec`) |
| **Full-Stack Engineer** | Code Architecture & Build | `agy/gemini-4-hydrogen-medium` | Isolated | Bubblewrap (`bwrap`) / Seatbelt (`sandbox-exec`) |
| **UI Designer** | Interface Design & Tokens | `agy/gemini-4-hydrogen-medium` | Isolated | Bubblewrap (`bwrap`) / Seatbelt (`sandbox-exec`) |
| **QA & E2E Verifier** | Automated Browser Testing | `agy/gemini-4-hydrogen-medium` | Isolated | Obscura V8 / Chromium |
| **DevOps & Security** | Sandboxing & Infrastructure | `agy/gemini-4-hydrogen-medium` | Shared | Bubblewrap (`bwrap`) / Seatbelt (`sandbox-exec`) |
| **SEO & Growth** | Technical SEO & Documentation | `agy/gemini-4-hydrogen-medium` | Shared | Bubblewrap (`bwrap`) / Seatbelt (`sandbox-exec`) |

### Teammate Features & API:
- **Interactive Bots Workstation**: Dedicated `Bots` tab (`#botsBtn`) in the workspace switcher alongside Home, Mesh, Flow, Plan, Code, Trace, and Control.
- **Direct Prompt Console**: Interactive prompt bar with suggested starter actions and real-time execution cards powered by `agy`.
- **Computer Sandbox Inspector**: Inspect working directory, platform sandbox engine (`bubblewrap` / `seatbelt`), active jobs, and browser display states.
- **Automated Routines**: Schedule cron routines or trigger on-demand maintenance runs.
- **RESTful Bot & Model Endpoints**:
  - `GET /api/bots`, `GET /api/bot?id=...`, `POST /api/bots/save`, `POST /api/bots/delete`, `POST /api/bots/run`, `GET /api/bots/computer?id=...`
  - `POST /api/bots/routine`, `POST /api/bots/routine/run`, `POST /api/bots/routine/delete`
  - `GET /v1/models`, `POST /v1/chat/completions`

---

## <a id="quickstart"></a>🛠️ Quickstart

### Prerequisites

- **Linux (Arch / Debian / Ubuntu)**: `bwrap` (Bubblewrap) and `git`
- **macOS (Apple Silicon / Intel)**: built-in `sandbox-exec` (Seatbelt) and `git`
- **Python 3.11 or later** (on macOS, install user-space via `uv python install 3.12`; `start.sh` auto-selects Python 3.11+)
- A configured model provider: Antigravity CLI (`agy`), a local `/v1` bridge, Ollama, or an OpenAI-compatible endpoint.

Clone the repository and run from the checkout:

```bash
./agent/jarvis/start.sh
```

The first start prepares the workspace, project templates, and agent notes.
- Open **http://127.0.0.1:8780** (or **http://kryzen.local:8780** after adding `kryzen.local` to `/etc/hosts`).
- For portless **`http://kryzen.local`** on macOS, use the included SSE-ready [`agent/jarvis/Caddyfile`](agent/jarvis/Caddyfile) with `caddy`.
- Explore the 3D scroll narrative at **http://127.0.0.1:8780/showcase**.

Use **Pause** to wait for a safe boundary and **Resume** to continue the same run. **Stop** cancels the active run and its queued messages. Completed writes and checkpoints stay available.

See [Setup](docs/SETUP.md) for workspace paths, credentials, sandbox networking, and optional service setup.

---

## 🧪 Running the Verification Test Suite

Run backend and browser regressions from the checkout. Browser QA requires Chromium or Chrome and `agent-browser`.

```bash
python3 -m unittest discover -s agent/jarvis/tests
python3 agent/jarvis/tests/run_browser_qa.py
```

The browser suite creates disposable projects and uses a fixture model.

---

## <a id="architecture"></a>📁 Repository Structure

```text
K.R.Y.Z.E.N/
├── agent/
│   ├── jarvis/              # Pure Python stdlib Mission Control server
│   │   ├── assets/          # Honeycomb SVG graphics, Lucide icons, vendored three/gsap/lenis
│   │   ├── ui/              # crimson-obsidian.css, brain3d.js, mesh3d.js, showcase.js, bots.js
│   │   ├── Caddyfile        # Optional port-80 SSE reverse proxy for http://kryzen.local
│   │   ├── bots.py          # Autonomous teammates, routines & sandbox registry
│   │   ├── engine.py        # Autonomous agent execution loop & ModelRouter
│   │   ├── mesh.py          # Topological sort, Manhattan routing & dynamic model discovery
│   │   ├── showcase.html    # 5-chapter 3D Scroll-Storytelling showcase (/showcase)
│   │   ├── start.sh         # Cross-platform launcher (Linux bwrap / macOS Seatbelt + Python 3.11+)
│   │   └── tests/           # Backend, cross-platform, bots, and browser regressions
│   ├── bridge/              # Sandboxed PC bridge (Bubblewrap on Linux / Seatbelt on macOS)
│   ├── workflow/            # Standard 0-to-100 project templates & compiler
│   └── runtime.env.example  # Non-secret configuration template
├── docs/                    # Architectural specs, setup guides, and SVG/PNG assets
│   ├── OVERVIEW.md          # Complete system specifications & vision
│   ├── SETUP.md             # Linux & macOS setup guide
│   └── assets/              # Obsidian Crimson hero banner, diagrams, and screens
├── DESIGN_SYSTEM.md         # Obsidian Crimson visual, typographic & 3D shader contract
├── LICENSE                  # MIT Open Source License
└── README.md                # Project documentation
```

---

## 🛡️ Security & Sandboxing

K.R.Y.Z.E.N is designed with strict execution boundaries:
- **Sandbox Enforced**: Shell commands, git operations, and `agy` invocations run inside **Bubblewrap (`bwrap`)** namespaces on Linux and **Seatbelt (`sandbox-exec`)** profiles on macOS, with network unshared by default (`KRYZEN_ALLOW_SANDBOX_NETWORK=0`).
- **Credentials**: Pass provider keys and access tokens through the server process environment or a service credential manager. The app omits them from runtime settings and API responses.
- **Privilege Separation**: System administration tasks (`sudo`, `pkexec`) are blocked inside agent sandboxes and require explicit user authorization.

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more details.

---

<p align="center">
  Built with Obsidian Crimson precision. Designed for engineers who demand craftsmanship in autonomous AI.
</p>
