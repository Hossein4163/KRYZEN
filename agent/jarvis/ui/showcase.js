/**
 * @fileoverview K.R.Y.Z.E.N Standalone Awwwards 3D Scroll-World Showcase.
 * Drives a single persistent Three.js WebGL obsidian-crimson scene synchronized
 * with Lenis smooth scroll, GSAP ScrollTrigger, live `/api/config` & `/api/bots`
 * telemetry, pointer raycast inspection, and strict lifecycle disposal.
 */

import * as THREE from '/assets/vendor/three.module.js';
import Lenis from '/assets/vendor/lenis.module.js';
import {
  createBrainCoreAssembly,
  computeBrainStagePositions,
  computeBrainAgentPosition,
  createNeuronSomaMaterial,
  createAxonalConduitMaterial,
  createSynapticHaloRingMaterial,
} from './brain3d.js';

/**
 * Eight deterministic stage definitions matching `agent/jarvis/mesh.py`.
 * @type {ReadonlyArray<{id: string, index: number, code: string, label: string, gate: string, description: string}>}
 */
export const PIPELINE_STAGES = Object.freeze([
  {
    id: 'start',
    index: 0,
    code: 'STAGE 01 · START',
    label: 'Start',
    gate: 'GATE OPEN',
    description:
      'Decomposes goals into atomic milestones, selects the specialist cohort, and establishes a reversible project checkpoint.',
  },
  {
    id: 'discover',
    index: 1,
    code: 'STAGE 02 · DISCOVER',
    label: 'Discover',
    gate: 'INDEXING',
    description:
      'Maps repository topology, dependency invariants, API schemas, and external constraints before any plan is drafted.',
  },
  {
    id: 'plan',
    index: 2,
    code: 'STAGE 03 · PLAN',
    label: 'Plan',
    gate: 'ARCHITECTURAL LOCK',
    description:
      'Produces hexagonal contracts, ordered task queues, and explicit verification assertions across specialist boundaries.',
  },
  {
    id: 'design',
    index: 3,
    code: 'STAGE 04 · DESIGN',
    label: 'Design',
    gate: 'TOKEN VERIFIED',
    description:
      'Enforces Obsidian & Crimson design tokens, 4px/8px spacing discipline, GPU-composited motion, and accessible contrast.',
  },
  {
    id: 'build',
    index: 4,
    code: 'STAGE 05 · BUILD',
    label: 'Build',
    gate: 'SANDBOX ACTIVE',
    description:
      'Dispatches parallel specialist edits inside isolated workspaces with strict scope boundaries and zero secret leakage.',
  },
  {
    id: 'verify',
    index: 5,
    code: 'STAGE 06 · VERIFY',
    label: 'Verify',
    gate: 'OBSCURA V8',
    description:
      'Executes syntax checks, unit suites, headless DOM overflow probes, and security audits before marking completion.',
  },
  {
    id: 'launch',
    index: 6,
    code: 'STAGE 07 · LAUNCH',
    label: 'Launch',
    gate: 'RELEASE READY',
    description:
      'Validates systemd service specs, container parity, health endpoints, and deterministic rollback checkpoints.',
  },
  {
    id: 'grow',
    index: 7,
    code: 'STAGE 08 · GROW',
    label: 'Grow',
    gate: 'TELEMETRY LIVE',
    description:
      'Generates Schema.org structured metadata, run-trace summaries, and iterative backlog refinements from live telemetry.',
  },
]);

/**
 * Fallback roster of 14 specialist agents used when `/api/config` is offline.
 * @type {ReadonlyArray<object>}
 */
export const DEFAULT_AGENTS = Object.freeze([
  {
    name: 'DevPilot Orchestrator',
    kind: 'specialist',
    stage: 'start',
    model: 'gemini-4-hydrogen-medium',
    role: 'Product Lead & Mesh Coordinator',
    description: 'Coordinates the 14-specialist cohort, enforces stage gates, and validates every handoff.',
    tools: ['think', 'project_resume', 'project_checkpoint', 'agy_run'],
  },
  {
    name: 'Research Scout',
    kind: 'specialist',
    stage: 'discover',
    model: 'gemini-4-hydrogen-medium',
    role: 'Codebase & Reference Discovery',
    description: 'Indexes repository structure, AST symbols, and external documentation before architecture begins.',
    tools: ['pc_read_file', 'pc_list_dir', 'web_search'],
  },
  {
    name: 'Domain Analyst',
    kind: 'specialist',
    stage: 'discover',
    model: 'gemini-4-hydrogen-medium',
    role: 'Constraint & Schema Auditor',
    description: 'Extracts API contracts, database invariants, and edge-case boundaries from legacy code.',
    tools: ['pc_read_file', 'pc_shell'],
  },
  {
    name: 'Systems Architect',
    kind: 'specialist',
    stage: 'plan',
    model: 'gemini-4-hydrogen-medium',
    role: 'Hexagonal Topology & Contracts',
    description: 'Designs decoupled domain, service, and adapter boundaries with clean dependency flow.',
    tools: ['think', 'pc_read_file', 'pc_write_file'],
  },
  {
    name: 'Task Planner',
    kind: 'specialist',
    stage: 'plan',
    model: 'gemini-4-hydrogen-medium',
    role: 'Milestone & Dependency Graph',
    description: 'Breaks specifications into atomic, parallelizable execution tickets with verification gates.',
    tools: ['think', 'project_checkpoint'],
  },
  {
    name: 'Swiss UI Designer',
    kind: 'specialist',
    stage: 'design',
    model: 'gemini-4-hydrogen-medium',
    role: 'Obsidian & Crimson Design Systems',
    description: 'Crafts semantic CSS token architectures, responsive grids, and accessible contrast.',
    tools: ['pc_read_file', 'pc_write_file', 'browser'],
  },
  {
    name: 'Motion & WebGL Director',
    kind: 'specialist',
    stage: 'design',
    model: 'gemini-4-hydrogen-medium',
    role: 'Three.js, Shaders & GSAP Choreography',
    description: 'Directs 60fps Three.js scroll worlds, custom GLSL shaders, and GPU-composited transitions.',
    tools: ['pc_write_file', 'browser'],
  },
  {
    name: 'Backend Engineer',
    kind: 'specialist',
    stage: 'build',
    model: 'gemini-4-hydrogen-medium',
    role: 'Resilient APIs & Persistence',
    description: 'Implements typed REST/SSE handlers, schema validation, and safe transaction lifecycles.',
    tools: ['pc_shell', 'pc_read_file', 'pc_write_file'],
  },
  {
    name: 'Frontend Engineer',
    kind: 'specialist',
    stage: 'build',
    model: 'gemini-4-hydrogen-medium',
    role: 'Zero-Bundler ES Modules & State',
    description: 'Builds reactive vanilla ES modules, SSE event streams, and responsive operator views.',
    tools: ['pc_read_file', 'pc_write_file', 'pc_shell'],
  },
  {
    name: 'Full-Stack Builder',
    kind: 'specialist',
    stage: 'build',
    model: 'gemini-4-hydrogen-medium',
    role: 'End-to-End Feature Delivery',
    description: 'Bridges backend routes, state stores, and interactive UI components with full test coverage.',
    tools: ['agy_run', 'pc_shell', 'pc_write_file'],
  },
  {
    name: 'QA Verifier',
    kind: 'specialist',
    stage: 'verify',
    model: 'gemini-4-hydrogen-medium',
    role: 'Automated Suites & Obscura V8',
    description: 'Executes unit tests, headless browser viewport checks, and regression verification.',
    tools: ['browser', 'pc_shell', 'pc_job_status'],
  },
  {
    name: 'Security Auditor',
    kind: 'specialist',
    stage: 'verify',
    model: 'gemini-4-hydrogen-medium',
    role: 'Bubblewrap & Trust Boundaries',
    description: 'Audits sandbox escapes, credential exposure, input validation, and privilege isolation.',
    tools: ['pc_shell', 'pc_read_file'],
  },
  {
    name: 'DevOps Engineer',
    kind: 'specialist',
    stage: 'launch',
    model: 'gemini-4-hydrogen-medium',
    role: 'Bubblewrap, Containers & Systemd',
    description: 'Hardens runtime services, container builds, health probes, and deterministic restarts.',
    tools: ['pc_shell', 'pc_job_status', 'pc_write_file'],
  },
  {
    name: 'Growth & SEO Specialist',
    kind: 'specialist',
    stage: 'grow',
    model: 'gemini-4-hydrogen-medium',
    role: 'JSON-LD Schemas & Telemetry',
    description: 'Authors Schema.org structured markup, crawlability audits, and growth telemetry pipelines.',
    tools: ['web_search', 'pc_read_file', 'pc_write_file'],
  },
]);

/**
 * Fallback autonomous bots matching `agent/jarvis/bots.py` `DEFAULT_BOTS`.
 * @type {ReadonlyArray<object>}
 */
export const DEFAULT_BOTS = Object.freeze([
  {
    id: 'devpilot-orchestrator',
    name: 'DevPilot Orchestrator',
    kind: 'bot',
    stage: 'start',
    model: 'gemini-4-hydrogen-medium',
    role: 'Product Lead & Mesh Coordinator',
    description: 'Persistent teammate aligning milestones, git deltas, and stage gate locks on schedule.',
    sandbox_type: 'bubblewrap',
    tools: ['think', 'project_resume', 'project_checkpoint', 'agy_run'],
    routines: [{ title: 'Milestone & Gate Alignment', schedule: '0 9 * * 1-5', active: true }],
  },
  {
    id: 'fullstack-builder',
    name: 'Full-Stack Engineer',
    kind: 'bot',
    stage: 'build',
    model: 'gemini-4-hydrogen-medium',
    role: 'System Architecture & Implementation',
    description: 'Autonomous implementation teammate executing clean architecture builds inside Bubblewrap.',
    sandbox_type: 'bubblewrap',
    tools: ['agy_run', 'pc_shell', 'pc_read_file', 'pc_write_file'],
    routines: [],
  },
  {
    id: 'ui-vibe-designer',
    name: 'Swiss UI Designer',
    kind: 'bot',
    stage: 'design',
    model: 'gemini-4-hydrogen-medium',
    role: 'Tactile Vibe & Interface Systems',
    description: 'Maintains high-contrast obsidian-crimson tokens, spacing rhythm, and layout polish.',
    sandbox_type: 'bubblewrap',
    tools: ['agy_run', 'pc_shell', 'browser'],
    routines: [],
  },
  {
    id: 'qa-verifier',
    name: 'QA & E2E Verifier',
    kind: 'bot',
    stage: 'verify',
    model: 'gemini-4-hydrogen-medium',
    role: 'Automated Testing & Browser QA',
    description: 'Runs scheduled Obscura V8 and headless Chromium sweeps across responsive breakpoints.',
    sandbox_type: 'bubblewrap',
    tools: ['browser', 'pc_shell', 'pc_job_status'],
    routines: [{ title: 'Headless Browser QA Suite', schedule: '0 18 * * 1-5', active: true }],
  },
  {
    id: 'security-devops',
    name: 'DevOps & Security',
    kind: 'bot',
    stage: 'launch',
    model: 'gemini-4-hydrogen-medium',
    role: 'Sandboxing, Containers & Security',
    description: 'Audits Bubblewrap namespace confinement, zero plaintext secrets, and service uptime.',
    sandbox_type: 'bubblewrap',
    tools: ['pc_shell', 'pc_job_status', 'pc_read_file'],
    routines: [],
  },
  {
    id: 'growth-seo',
    name: 'Growth & SEO Specialist',
    kind: 'bot',
    stage: 'grow',
    model: 'gemini-4-hydrogen-medium',
    role: 'Technical SEO & Schema Markup',
    description: 'Generates validated JSON-LD graphs, sitemaps, and technical crawl health diagnostics.',
    sandbox_type: 'bubblewrap',
    tools: ['web_search', 'web_fetch', 'pc_write_file'],
    routines: [],
  },
]);

/**
 * Chapter-driven camera and world transformation keyframes for scroll progress `0 -> 1`.
 * Each entry defines spatial targets interpolated continuously via damped smoothing.
 * @type {ReadonlyArray<{camera: number[], lookAt: number[], coreScale: number, ringSpread: number, pipelineMix: number, swarmSpread: number, cageMix: number, rimIntensity: number}>}
 */
const CHAPTER_STATES = Object.freeze([
  // Chapter 01: Central Neural Core (right-weighted framing on desktop)
  {
    camera: [-0.85, 0.45, 7.4],
    lookAt: [-1.05, 0.1, 0.0],
    coreScale: 1.04,
    ringSpread: 1.0,
    pipelineMix: 0.16,
    swarmSpread: 0.22,
    cageMix: 0.12,
    rimIntensity: 3.4,
  },
  // Chapter 02: 0 -> 100 Autonomous Pipeline Spine
  {
    camera: [3.2, 1.55, 8.6],
    lookAt: [0.4, -0.15, 0.2],
    coreScale: 0.72,
    ringSpread: 1.35,
    pipelineMix: 1.0,
    swarmSpread: 0.65,
    cageMix: 0.16,
    rimIntensity: 4.1,
  },
  // Chapter 03: 14 Specialists + Bots Constellation
  {
    camera: [0.0, 2.35, 9.8],
    lookAt: [0.0, 0.0, 0.0],
    coreScale: 0.64,
    ringSpread: 1.6,
    pipelineMix: 0.32,
    swarmSpread: 1.0,
    cageMix: 0.2,
    rimIntensity: 3.8,
  },
  // Chapter 04: Bubblewrap & Obscura V8 Containment Lattice
  {
    camera: [1.35, -0.4, 6.4],
    lookAt: [0.15, 0.0, 0.0],
    coreScale: 0.92,
    ringSpread: 0.85,
    pipelineMix: 0.24,
    swarmSpread: 0.48,
    cageMix: 1.0,
    rimIntensity: 4.8,
  },
  // Chapter 05: Command Center Ready
  {
    camera: [0.0, 0.6, 8.4],
    lookAt: [0.0, -0.35, 0.0],
    coreScale: 1.12,
    ringSpread: 1.25,
    pipelineMix: 0.62,
    swarmSpread: 0.85,
    cageMix: 0.42,
    rimIntensity: 4.2,
  },
]);

/**
 * Escapes unsafe HTML characters before interpolating dynamic strings into DOM templates.
 * @param {unknown} value - Arbitrary input value.
 * @returns {string} HTML-safe escaped string.
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes a raw `/api/config` or `/api/bots` record into a unified inspector entity.
 * @param {object} raw - Source agent or bot payload.
 * @param {'specialist'|'bot'} kind - Entity category.
 * @returns {{id: string, name: string, kind: 'specialist'|'bot', stage: string, model: string, role: string, description: string, boundary: string, tools: string[], routines: string[]}} Normalized entity descriptor.
 */
function normalizeEntity(raw, kind) {
  const name = String(raw?.name || raw?.id || 'Unnamed Unit');
  const id = String(raw?.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  const rawTools = Array.isArray(raw?.tools) ? raw.tools : [];
  const tools = rawTools.map((t) => (typeof t === 'string' ? t : String(t?.title || t?.name || ''))).filter(Boolean);
  const rawRoutines = Array.isArray(raw?.routines) ? raw.routines : [];
  const routines = rawRoutines
    .map((r) => (r?.title ? `${r.title}${r.schedule ? ` (${r.schedule})` : ''}` : ''))
    .filter(Boolean);

  return {
    id,
    name,
    kind,
    stage: String(raw?.stage || (kind === 'bot' ? 'autonomous' : 'build')).toLowerCase(),
    model: String(raw?.model || 'gemini-4-hydrogen-medium').split('/').pop() || 'gemini-4-hydrogen-medium',
    role: String(raw?.role || (kind === 'bot' ? 'Autonomous Teammate' : 'Specialist Agent')),
    description: String(
      raw?.description ||
        'Operates within K.R.Y.Z.E.N stage gates with scoped filesystem and shell tooling.'
    ),
    boundary: String(raw?.sandbox_type || 'bubblewrap'),
    tools: tools.slice(0, 6),
    routines,
  };
}

/**
 * Creates the custom GLSL shader material for Chapter 4's Bubblewrap/Obscura V8
 * containment shell with animated longitudinal scanlines and Fresnel edge glow.
 * @returns {THREE.ShaderMaterial} Additive transparent containment ShaderMaterial.
 */
function createContainmentShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.12 },
      uCrimson: { value: new THREE.Color(0xff2a2a) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCrimson;

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 2.2);
        float scan = smoothstep(0.86, 1.0, sin(vLocalPos.y * 14.0 - uTime * 3.4));
        float grid = smoothstep(0.92, 1.0, abs(sin(vLocalPos.x * 9.0) * sin(vLocalPos.z * 9.0)));
        float alpha = (fresnel * 0.7 + scan * 0.35 + grid * 0.2) * uOpacity;
        gl_FragColor = vec4(uCrimson, clamp(alpha, 0.0, 0.85));
      }
    `,
  });
}

/**
 * Persistent One-World 3D WebGL Controller for the K.R.Y.Z.E.N Showcase.
 * Manages scene construction, chapter-driven interpolation, raycast inspection,
 * reduced-motion static snapshots, visibility pausing, and full VRAM disposal.
 */
export class KryzenScrollWorld {
  /**
   * Constructs and mounts the WebGL world onto the given canvas element.
   * @param {HTMLCanvasElement} canvas - Target fullscreen canvas element.
   * @param {object} [options] - Optional runtime callbacks and motion flags.
   * @param {boolean} [options.reducedMotion=false] - Whether reduced motion is active.
   * @param {(node: object|null, clientX: number, clientY: number) => void} [options.onHoverNode] - Callback when a 3D swarm beacon is hovered.
   * @param {(node: object) => void} [options.onSelectNode] - Callback when a 3D swarm beacon is clicked.
   * @param {(lost: boolean) => void} [options.onContextChange] - Callback when WebGL context is lost or restored.
   * @throws {Error} Throws if WebGL initialization fails so caller can enable static poster fallback.
   */
  constructor(canvas, options = {}) {
    if (!canvas) {
      throw new Error('Showcase canvas element is required');
    }

    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.onHoverNode = options.onHoverNode || (() => {});
    this.onSelectNode = options.onSelectNode || (() => {});
    this.onContextChange = options.onContextChange || (() => {});

    this.disposed = false;
    this.paused = false;
    this.contextLost = false;
    this.rafId = 0;
    this.scrollProgress = 0;
    this.activeChapter = 0;
    this.activePipelineStage = 0;
    this.hoveredNode = null;
    this.selectedEntityId = null;

    this.pointer = new THREE.Vector2(-99, -99);
    this.pointerClient = { x: 0, y: 0, dirty: false };
    this.pointerParallax = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();

    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.elapsed = 0;

    this.lookAtCurrent = new THREE.Vector3(-1.05, 0.1, 0);
    this.lookAtTarget = new THREE.Vector3(-1.05, 0.1, 0);
    this.cameraTarget = new THREE.Vector3(-0.85, 0.45, 7.4);
    this.isDesktop = window.innerWidth >= 768;

    this.currentMix = {
      coreScale: 1.04,
      ringSpread: 1.0,
      pipelineMix: 0.16,
      swarmSpread: 0.22,
      cageMix: 0.12,
      rimIntensity: 3.4,
    };

    // Reusable math temporaries and cortical shockwave/cascade state (zero per-frame allocations)
    this._dummy = new THREE.Object3D();
    this._tempVec = new THREE.Vector3();
    this._tempColor = new THREE.Color();
    this._brainCenter = new THREE.Vector3(0, 0, 0);
    this.brainAssembly = null;
    this.brainPulseOrigin = new THREE.Vector3(0, 0.25, 0.35);
    this.brainPulseAge = 10.0;
    this.cascadeEnergy = 0;
    this.cascadePhase = 0;
    this.packetPhase = 0;
    this.spineFlowTime = 0;

    this.initRenderer();
    this.initSceneAndLights();
    this.buildNeuralCore();
    this.buildPipelineSpine();
    this.buildSwarmConstellation([...DEFAULT_AGENTS, ...DEFAULT_BOTS]);
    this.buildContainmentCage();
    this.buildEmberField();
    this.bindEvents();
    this.handleResize();

    if (this.reducedMotion) {
      this.renderStaticSnapshot(0);
    } else {
      this.startLoop();
    }
  }

  /**
   * Initializes the Three.js WebGLRenderer with ACESFilmic tone mapping and clamped DPR.
   * @returns {void}
   * @throws {Error} Throws if WebGL context cannot be created.
   */
  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });

    const isMobile = window.innerWidth < 768;
    const maxDpr = isMobile ? 1.2 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  /**
   * Creates the Obsidian scene, exponential fog, PerspectiveCamera, and lighting rig.
   * @returns {void}
   */
  initSceneAndLights() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050507, 0.032);

    const aspect = Math.max(window.innerWidth, 1) / Math.max(window.innerHeight, 1);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.1, 80);
    this.camera.position.set(-0.9, 0.45, 7.2);

    this.ambientLight = new THREE.AmbientLight(0x282328, 1.35);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xf5f2f2, 1.65);
    this.keyLight.position.set(5, 7, 6);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0xe60000, 3.4, 24, 1.6);
    this.rimLight.position.set(-3.2, 1.8, 3.4);
    this.scene.add(this.rimLight);

    this.underFillLight = new THREE.PointLight(0xff2a2a, 1.4, 18, 1.8);
    this.underFillLight.position.set(2.4, -3.2, 2.2);
    this.scene.add(this.underFillLight);
  }

  /**
   * Builds the Chapter 1 Central Neural Core: anatomical 3D Obsidian & Crimson
   * Brain Connectome (`createBrainCoreAssembly`) wrapped by two additive orbital
   * synaptic halo rings (`createSynapticHaloRingMaterial`).
   * @returns {void}
   */
  buildNeuralCore() {
    this.coreGroup = new THREE.Group();
    this.scene.add(this.coreGroup);

    this.brainAssembly = createBrainCoreAssembly({
      scale: 1.24,
      segW: 44,
      segH: 32,
      synapseCount: 380,
      opacity: 0.56,
      axonalOpacity: 0.72,
      pixelRatio: this.renderer.getPixelRatio(),
    });
    this.coreGroup.add(this.brainAssembly.group);

    this.orbitalRings = [];
    const ringSpecs = [
      {
        radius: 2.52,
        tube: 0.011,
        tiltX: 0.42,
        tiltZ: 0.22,
        color: 0xe60000,
        hotColor: 0xff7070,
        opacity: 0.58,
        seed: 0.12,
      },
      {
        radius: 2.88,
        tube: 0.008,
        tiltX: -0.58,
        tiltZ: 0.48,
        color: 0xd92626,
        hotColor: 0xf5f2f2,
        opacity: 0.34,
        seed: 0.64,
      },
    ];

    ringSpecs.forEach((spec) => {
      const ringGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 10, 96);
      const ringMat = createSynapticHaloRingMaterial({
        color: spec.color,
        hotColor: spec.hotColor,
        activity: 0.52,
        opacity: spec.opacity,
        seed: spec.seed,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      this.coreGroup.add(ringMesh);
      this.orbitalRings.push({
        mesh: ringMesh,
        mat: ringMat,
        baseOpacity: spec.opacity,
        tiltX: spec.tiltX,
        tiltZ: spec.tiltZ,
      });
    });
  }

  /**
   * Builds the Chapter 2 0->100 Cortical Pipeline Spine: 8 stage cortical hubs
   * anchored across anatomical brain lobes (`computeBrainStagePositions`),
   * connected by a bioluminescent `createAxonalConduitMaterial` spine tube,
   * `createSynapticHaloRingMaterial` pylon collars, and 28 streaming instanced packets.
   * @returns {void}
   */
  buildPipelineSpine() {
    this.pipelineGroup = new THREE.Group();
    this.scene.add(this.pipelineGroup);

    this.stagePosMap = computeBrainStagePositions(PIPELINE_STAGES, 1.48);
    this.stagePositions = PIPELINE_STAGES.map((stage) =>
      (this.stagePosMap.get(stage.id) || new THREE.Vector3()).clone()
    );

    this.pipelineCurve = new THREE.CatmullRomCurve3(this.stagePositions);
    const tubeGeo = new THREE.TubeGeometry(this.pipelineCurve, 96, 0.019, 8, false);
    this.pipelineTubeMat = createAxonalConduitMaterial({
      color: 0xe60000,
      hotColor: 0xff6b6b,
      active: 0.32,
      opacity: 0.72,
      speed: 1.35,
      phase: 0.0,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, this.pipelineTubeMat);
    this.pipelineGroup.add(tubeMesh);

    const pylonGeo = new THREE.OctahedronGeometry(0.115, 0);
    const collarGeo = new THREE.TorusGeometry(0.185, 0.009, 8, 24);

    this.pipelinePylons = this.stagePositions.map((pt, index) => {
      const pylonGroup = new THREE.Group();
      pylonGroup.position.copy(pt);

      const pylonMat = new THREE.MeshStandardMaterial({
        color: 0x121216,
        emissive: 0xe60000,
        emissiveIntensity: index === 0 ? 1.45 : 0.35,
        metalness: 0.8,
        roughness: 0.28,
        flatShading: true,
      });
      const pylonMesh = new THREE.Mesh(pylonGeo, pylonMat);
      pylonGroup.add(pylonMesh);

      const collarMat = createSynapticHaloRingMaterial({
        color: 0xe60000,
        hotColor: 0xff7070,
        activity: index === 0 ? 1.0 : 0.35,
        opacity: 0.65,
        seed: index / Math.max(this.stagePositions.length, 1),
      });
      const collarMesh = new THREE.Mesh(collarGeo, collarMat);
      collarMesh.rotation.x = Math.PI * 0.5;
      pylonGroup.add(collarMesh);

      this.pipelineGroup.add(pylonGroup);
      return { group: pylonGroup, mesh: pylonMesh, mat: pylonMat, collarMat, index };
    });

    const packetGeo = new THREE.OctahedronGeometry(0.042, 0);
    const packetMat = new THREE.MeshBasicMaterial({
      color: 0xff3b3b,
      transparent: true,
      opacity: 0.92,
    });
    this.packetCount = 28;
    this.packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, this.packetCount);
    this.packetMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pipelineGroup.add(this.packetMesh);
  }

  /**
   * Builds the Chapter 3 Constellation of smooth translucent-obsidian Neuron Soma
   * spheres (`IcosahedronGeometry(0.125, 2)` + `createNeuronSomaMaterial`) around
   * cortical lobes with additive `createSynapticHaloRingMaterial` receptor rings
   * and batched additive dendritic tether lines back to each stage hub.
   * Each soma carries entity metadata in `userData` for raycast hover & click inspection.
   * @param {Array<object>} entities - Unified list of specialists and autonomous bots.
   * @returns {void}
   */
  buildSwarmConstellation(entities) {
    if (this.swarmGroup) {
      this.disposeObject3D(this.swarmGroup);
      this.scene.remove(this.swarmGroup);
    }

    this.swarmGroup = new THREE.Group();
    this.scene.add(this.swarmGroup);
    this.swarmNodes = [];
    this.swarmMeshes = [];

    const somaGeo = new THREE.IcosahedronGeometry(0.125, 2);
    const haloGeo = new THREE.TorusGeometry(0.172, 0.006, 8, 36);

    const normalized = entities.map((item) =>
      item.kind === 'bot' ? normalizeEntity(item, 'bot') : normalizeEntity(item, 'specialist')
    );

    const stageGroups = new Map();
    const resolvedEntries = normalized.map((entity, idx) => {
      const stageId = this.stagePosMap?.has(entity.stage)
        ? entity.stage
        : PIPELINE_STAGES[idx % PIPELINE_STAGES.length].id;
      if (!stageGroups.has(stageId)) {
        stageGroups.set(stageId, []);
      }
      const list = stageGroups.get(stageId);
      const slotIdx = list.length;
      list.push(entity);
      return { entity, stageId, slotIdx };
    });

    const nodeCount = Math.max(resolvedEntries.length, 1);
    const tetherPositions = new Float32Array(nodeCount * 6);
    const tetherColors = new Float32Array(nodeCount * 6);

    this.swarmTetherGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(tetherPositions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colAttr = new THREE.BufferAttribute(tetherColors, 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    this.swarmTetherGeo.setAttribute('position', posAttr);
    this.swarmTetherGeo.setAttribute('color', colAttr);

    const tetherMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.swarmTetherMesh = new THREE.LineSegments(this.swarmTetherGeo, tetherMat);
    this.swarmTetherMesh.frustumCulled = false;
    this.swarmGroup.add(this.swarmTetherMesh);

    resolvedEntries.forEach(({ entity, stageId, slotIdx }, idx) => {
      const siblingCount = stageGroups.get(stageId)?.length || 1;
      const stagePos = this.stagePosMap?.get(stageId) || new THREE.Vector3(0, 0.25, 0.35);
      const basePos = computeBrainAgentPosition(stagePos, slotIdx, siblingCount, this._brainCenter);
      const deltaPos = basePos.clone().sub(stagePos);
      const isBot = entity.kind === 'bot';
      const seed = ((idx * 0.37) % 1 + 1) % 1;

      const mat = createNeuronSomaMaterial({
        color: isBot ? 0xff2a2a : 0xe60000,
        obsidianColor: 0x09090e,
        hotColor: isBot ? 0xff7a7a : 0xff4d4d,
        activity: isBot ? 0.45 : 0.28,
        selected: 0.0,
        opacity: 0.92,
        seed,
      });

      const mesh = new THREE.Mesh(somaGeo, mat);
      mesh.position.copy(basePos);
      mesh.renderOrder = 3;
      mesh.userData = { entity, basePos, index: idx };

      const baseHaloOpacity = isBot ? 0.72 : 0.52;
      const haloMat = createSynapticHaloRingMaterial({
        color: isBot ? 0xff3b3b : 0xe60000,
        hotColor: 0xff8080,
        activity: isBot ? 0.55 : 0.35,
        opacity: baseHaloOpacity,
        seed: ((idx * 0.29) % 1 + 1) % 1,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.rotation.set(Math.PI * 0.38, (idx % 3) * 0.4, 0);
      haloMesh.renderOrder = 4;
      mesh.add(haloMesh);

      const baseOffset = idx * 6;
      tetherPositions[baseOffset] = stagePos.x;
      tetherPositions[baseOffset + 1] = stagePos.y;
      tetherPositions[baseOffset + 2] = stagePos.z;
      tetherPositions[baseOffset + 3] = basePos.x;
      tetherPositions[baseOffset + 4] = basePos.y;
      tetherPositions[baseOffset + 5] = basePos.z;

      this.swarmGroup.add(mesh);
      this.swarmMeshes.push(mesh);
      this.swarmNodes.push({
        mesh,
        mat,
        haloMesh,
        haloMat,
        baseHaloOpacity,
        entity,
        stagePos,
        basePos,
        deltaPos,
      });
    });

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  /**
   * Builds the Chapter 4 Bubblewrap & Obscura V8 cranial containment cage
   * as an elongated ellipsoid (`[1.12, 0.94, 1.38]` around `radius: 2.55`)
   * wrapping cleanly around the 3D brain silhouette.
   * @returns {void}
   */
  buildContainmentCage() {
    this.cageGroup = new THREE.Group();
    this.scene.add(this.cageGroup);

    const cageRadius = 2.55;
    const cageScaleX = 1.12;
    const cageScaleY = 0.94;
    const cageScaleZ = 1.38;

    const latticeGeo = new THREE.IcosahedronGeometry(cageRadius, 1);
    const latticeEdges = new THREE.EdgesGeometry(latticeGeo);
    latticeGeo.dispose();

    this.cageWireMat = new THREE.LineBasicMaterial({
      color: 0xe60000,
      transparent: true,
      opacity: 0.16,
    });
    this.cageWire = new THREE.LineSegments(latticeEdges, this.cageWireMat);
    this.cageWire.scale.set(cageScaleX, cageScaleY, cageScaleZ);
    this.cageGroup.add(this.cageWire);

    const shellGeo = new THREE.IcosahedronGeometry(2.48, 2);
    this.cageShaderMat = createContainmentShaderMaterial();
    this.cageShell = new THREE.Mesh(shellGeo, this.cageShaderMat);
    this.cageShell.scale.set(cageScaleX, cageScaleY, cageScaleZ);
    this.cageGroup.add(this.cageShell);

    // 6 corner clamp octants reinforcing containment ellipsoid poles
    const clampGeo = new THREE.OctahedronGeometry(0.14, 0);
    const clampMat = new THREE.MeshStandardMaterial({
      color: 0x191920,
      emissive: 0xe60000,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.2,
    });
    const offsets = [
      [cageRadius * cageScaleX, 0, 0],
      [-cageRadius * cageScaleX, 0, 0],
      [0, cageRadius * cageScaleY, 0],
      [0, -cageRadius * cageScaleY, 0],
      [0, 0, cageRadius * cageScaleZ],
      [0, 0, -cageRadius * cageScaleZ],
    ];
    offsets.forEach(([x, y, z]) => {
      const clamp = new THREE.Mesh(clampGeo, clampMat);
      clamp.position.set(x, y, z);
      this.cageGroup.add(clamp);
    });
  }

  /**
   * Builds an instanced GPU-friendly ember/spark field of 720 micro-octahedrons.
   * @returns {void}
   */
  buildEmberField() {
    this.emberCount = 720;
    const sparkGeo = new THREE.OctahedronGeometry(0.026, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
    });

    this.emberMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, this.emberCount);
    this.emberMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.emberData = [];

    for (let i = 0; i < this.emberCount; i += 1) {
      const radius = 3.5 + Math.random() * 14.0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.08 + Math.random() * 0.24;
      const scale = 0.45 + Math.random() * 1.15;

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = (Math.random() - 0.5) * 11.0;
      const z = radius * Math.sin(phi) * Math.sin(theta) - 2.0;

      this.emberData.push({ x, y, z, speed, scale, phase: Math.random() * Math.PI * 2 });

      this._dummy.position.set(x, y, z);
      this._dummy.scale.setScalar(scale);
      this._dummy.updateMatrix();
      this.emberMesh.setMatrixAt(i, this._dummy.matrix);

      // Crimson-dominant sparks mixed with cool obsidian off-white stars
      if (i % 3 === 0) {
        this._tempColor.setHex(0xff2a2a);
      } else if (i % 3 === 1) {
        this._tempColor.setHex(0xe60000);
      } else {
        this._tempColor.setHex(0x8e878b);
      }
      this.emberMesh.setColorAt(i, this._tempColor);
    }

    this.emberMesh.instanceMatrix.needsUpdate = true;
    if (this.emberMesh.instanceColor) {
      this.emberMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.emberMesh);
  }

  /**
   * Updates swarm constellation beacons after live `/api/config` & `/api/bots` data resolves.
   * @param {Array<object>} entities - Combined normalized specialist and bot list.
   * @returns {void}
   */
  updateSwarmEntities(entities) {
    if (this.disposed || !Array.isArray(entities) || entities.length === 0) {
      return;
    }
    this.buildSwarmConstellation(entities);
    if (this.reducedMotion) {
      this.renderStaticSnapshot(this.activeChapter);
    }
  }

  /**
   * Selects a pipeline stage pylon in Chapter 2 so its crimson core illuminates
   * and triggers a cortical surface shockwave across the 3D brain lobes.
   * @param {number} stageIndex - Zero-based stage index (`0..7`).
   * @returns {void}
   */
  setActivePipelineStage(stageIndex) {
    this.activePipelineStage = Math.max(0, Math.min(7, Number(stageIndex) || 0));
    const stagePos = this.stagePositions?.[this.activePipelineStage];
    if (stagePos && this.brainPulseOrigin) {
      this.brainPulseOrigin.copy(stagePos).divideScalar(1.24);
      this.brainPulseAge = 0;
    }
    if (this.reducedMotion) {
      this.renderStaticSnapshot(this.activeChapter);
    }
  }

  /**
   * Highlights a selected entity ID in the 3D swarm constellation.
   * @param {string|null} entityId - Normalized entity identifier or null.
   * @returns {void}
   */
  setSelectedEntity(entityId) {
    this.selectedEntityId = entityId || null;
    if (this.reducedMotion) {
      this.renderStaticSnapshot(this.activeChapter);
    }
  }

  /**
   * Fires a multi-lobe cortical shockwave across the 3D Brain Connectome:
   * sweeps `brainPulseOrigin` across cortical hubs, resets `brainPulseAge = 0`,
   * temporarily boosts `cascadeEnergy` to excite cortical shaders, accelerate
   * axonal conduit packets, and flash synaptic halo rings.
   * @param {number} [intensity=1.35] - Cascade excitation multiplier (`0.4..2.2`).
   * @returns {void}
   */
  triggerNeuralCascade(intensity = 1.35) {
    if (this.disposed) {
      return;
    }
    const clamped = Math.max(0.4, Math.min(2.2, Number(intensity) || 1.35));
    this.cascadeEnergy = Math.max(this.cascadeEnergy, clamped);
    this.cascadePhase = (this.cascadePhase + 1) % PIPELINE_STAGES.length;

    const stagePos = this.stagePositions?.[this.cascadePhase];
    if (stagePos && this.brainPulseOrigin) {
      this.brainPulseOrigin.copy(stagePos).divideScalar(1.24);
    } else if (this.brainPulseOrigin) {
      this.brainPulseOrigin.set(0.25, 0.28, 0.32);
    }
    this.brainPulseAge = 0;

    if (this.reducedMotion) {
      this.brainPulseAge = 0.22;
      this.renderStaticSnapshot(this.activeChapter);
      this.cascadeEnergy = 0;
    }
  }

  /**
   * Updates scroll progress (`0 -> 1`) and active chapter index (`0..4`).
   * Computes continuous interpolated camera and world targets across `CHAPTER_STATES`.
   * @param {number} progress - Normalized page scroll progress between `0` and `1`.
   * @param {number} [chapterIndex] - Optional discrete chapter index.
   * @returns {void}
   */
  updateFromScroll(progress, chapterIndex) {
    const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
    this.scrollProgress = clamped;

    const maxIdx = CHAPTER_STATES.length - 1;
    const scaled = clamped * maxIdx;
    const idxA = Math.min(Math.floor(scaled), maxIdx);
    const idxB = Math.min(idxA + 1, maxIdx);
    const localT = scaled - idxA;

    if (typeof chapterIndex === 'number') {
      this.activeChapter = Math.max(0, Math.min(maxIdx, chapterIndex));
    } else {
      this.activeChapter = Math.round(scaled);
    }

    const a = CHAPTER_STATES[idxA];
    const b = CHAPTER_STATES[idxB];
    const smoothT = localT * localT * (3 - 2 * localT);

    const narrow = window.innerWidth < 768;
    const zPullback = narrow ? 2.8 : 0.0;
    const mobileCenterFactor = narrow ? 0.15 : 1.0;

    this.cameraTarget.set(
      THREE.MathUtils.lerp(a.camera[0], b.camera[0], smoothT) * mobileCenterFactor,
      THREE.MathUtils.lerp(a.camera[1], b.camera[1], smoothT),
      THREE.MathUtils.lerp(a.camera[2], b.camera[2], smoothT) + zPullback
    );

    this.lookAtTarget.set(
      THREE.MathUtils.lerp(a.lookAt[0], b.lookAt[0], smoothT) * mobileCenterFactor,
      THREE.MathUtils.lerp(a.lookAt[1], b.lookAt[1], smoothT),
      THREE.MathUtils.lerp(a.lookAt[2], b.lookAt[2], smoothT)
    );

    this.targetMix = {
      coreScale: THREE.MathUtils.lerp(a.coreScale, b.coreScale, smoothT),
      ringSpread: THREE.MathUtils.lerp(a.ringSpread, b.ringSpread, smoothT),
      pipelineMix: THREE.MathUtils.lerp(a.pipelineMix, b.pipelineMix, smoothT),
      swarmSpread: THREE.MathUtils.lerp(a.swarmSpread, b.swarmSpread, smoothT),
      cageMix: THREE.MathUtils.lerp(a.cageMix, b.cageMix, smoothT),
      rimIntensity: THREE.MathUtils.lerp(a.rimIntensity, b.rimIntensity, smoothT),
    };

    if (this.reducedMotion) {
      this.renderStaticSnapshot(this.activeChapter);
    }
  }

  /**
   * Renders a single crisp static frame for `prefers-reduced-motion: reduce`.
   * Snaps camera and world transforms immediately without kinetic drift.
   * @param {number} [chapterIndex=0] - Target chapter index (`0..4`).
   * @returns {void}
   */
  renderStaticSnapshot(chapterIndex = 0) {
    if (this.disposed || this.contextLost) {
      return;
    }

    const state = CHAPTER_STATES[Math.max(0, Math.min(CHAPTER_STATES.length - 1, chapterIndex))];
    const narrow = window.innerWidth < 768;
    const zPullback = narrow ? 2.8 : 0.0;
    const xFactor = narrow ? 0.15 : 1.0;

    this.camera.position.set(state.camera[0] * xFactor, state.camera[1], state.camera[2] + zPullback);
    this.lookAtCurrent.set(state.lookAt[0] * xFactor, state.lookAt[1], state.lookAt[2]);
    this.camera.lookAt(this.lookAtCurrent);

    this.currentMix = {
      coreScale: state.coreScale,
      ringSpread: state.ringSpread,
      pipelineMix: state.pipelineMix,
      swarmSpread: state.swarmSpread,
      cageMix: state.cageMix,
      rimIntensity: state.rimIntensity,
    };

    this.applyWorldMix(0.016, 0.5);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Attaches window resize, pointer move/click, and WebGL context lifecycle listeners.
   * @returns {void}
   */
  bindEvents() {
    this._onResize = () => this.handleResize();
    this._onPointerMove = (event) => {
      if (this.reducedMotion) {
        return;
      }
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      this.pointer.x = (event.clientX / w) * 2 - 1;
      this.pointer.y = -(event.clientY / h) * 2 + 1;
      this.pointerClient.x = event.clientX;
      this.pointerClient.y = event.clientY;
      this.pointerParallax.set(this.pointer.x * 0.28, this.pointer.y * 0.18);

      const overUiOverlay = Boolean(
        event.target?.closest?.(
          'button, a, .sc-nav, .sc-inspector-card, .sc-telemetry-box, .sc-pillar-card, .sc-hud-card, .sc-stage-rail'
        )
      );
      if (overUiOverlay) {
        if (this.hoveredNode) {
          this.hoveredNode = null;
          this.onHoverNode(null, event.clientX, event.clientY);
        }
        this.pointerClient.dirty = false;
      } else {
        this.pointerClient.dirty = true;
      }
    };
    this._onPointerClick = () => {
      if (this.hoveredNode?.entity) {
        this.selectedEntityId = this.hoveredNode.entity.id;
        this.onSelectNode(this.hoveredNode.entity);
      }
    };
    this._onContextLost = (event) => {
      event.preventDefault();
      this.contextLost = true;
      this.stopLoop();
      this.onContextChange(true);
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      this.onContextChange(false);
      if (!this.reducedMotion && !this.paused) {
        this.startLoop();
      } else {
        this.renderStaticSnapshot(this.activeChapter);
      }
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('click', this._onPointerClick);
    this.canvas.addEventListener('webglcontextlost', this._onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored);
  }

  /**
   * Updates camera aspect ratio, narrow-viewport FOV pullback, and renderer bounds.
   * @returns {void}
   */
  handleResize() {
    if (this.disposed) {
      return;
    }
    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);
    const isMobile = width < 768;
    this.isDesktop = !isMobile;

    this.camera.aspect = width / height;
    this.camera.fov = isMobile ? 54 : 44;
    this.camera.updateProjectionMatrix();

    const maxDpr = isMobile ? 1.2 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height, false);

    this.updateFromScroll(this.scrollProgress, this.activeChapter);
  }

  /**
   * Pauses or resumes the `requestAnimationFrame` render loop on tab visibility changes.
   * @param {boolean} paused - True to pause rendering, false to resume.
   * @returns {void}
   */
  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.paused) {
      this.stopLoop();
    } else if (!this.reducedMotion && !this.contextLost && !this.disposed) {
      this.timer.update();
      this.startLoop();
    }
  }

  /**
   * Starts the frame loop if not already active.
   * @returns {void}
   */
  startLoop() {
    if (this.rafId || this.disposed || this.paused || this.contextLost || this.reducedMotion) {
      return;
    }
    const tick = () => {
      if (this.disposed || this.paused || this.contextLost) {
        this.rafId = 0;
        return;
      }
      this.timer.update();
      const dt = Math.min(this.timer.getDelta(), 1 / 30);
      this.elapsed += dt;
      this.renderFrame(dt, this.elapsed);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  /**
   * Cancels the active `requestAnimationFrame` callback.
   * @returns {void}
   */
  stopLoop() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  /**
   * Applies interpolated world transforms, brain connectome shaders, axonal conduit
   * spine packets, Neuron Soma shaders & halo rings, Chapter 1 hero right-tucking,
   * cortical cascade excitation, containment lattice pulse, and ember drift with
   * zero per-frame allocations.
   * @param {number} dt - Clamped frame delta in seconds.
   * @param {number} elapsed - Total elapsed time in seconds.
   * @returns {void}
   */
  applyWorldMix(dt, elapsed) {
    const mix = this.currentMix;
    const sSpread = mix.swarmSpread;
    const pMix = mix.pipelineMix;

    // Smoothly decay interactive Neural Cascade excitation
    this.cascadeEnergy = THREE.MathUtils.damp(this.cascadeEnergy, 0, 1.85, dt);
    if (this.cascadeEnergy < 0.002) {
      this.cascadeEnergy = 0;
    }
    const cascade = this.cascadeEnergy;

    // Accumulate phase smoothly when cascade accelerates axonal conduit velocity
    this.spineFlowTime += dt * (1.0 + cascade * 1.15);
    this.packetPhase = (this.packetPhase + dt * (0.065 + pMix * 0.095 + cascade * 0.14)) % 1;

    // Keep brain centered slightly right on desktop (x >= 0.45) in Chapter 1 so hero headline sits over clean obsidian
    const heroRightFactor = this.isDesktop ? THREE.MathUtils.clamp((0.42 - sSpread) / 0.2, 0, 1) : 0;
    const coreX = heroRightFactor * 0.58;
    const coreY = Math.sin(elapsed * 0.85) * 0.06;

    // Central 3D Brain Connectome + Orbital Synaptic Halo Rings
    this.coreGroup.scale.setScalar(mix.coreScale);
    this.coreGroup.rotation.y = elapsed * 0.14;
    this.coreGroup.position.set(coreX, coreY, 0);

    if (this.brainAssembly) {
      const brainEnergy = 0.65 + mix.cageMix * 0.45 + pMix * 0.25 + cascade * 0.85;
      if (cascade > 0.2 && this.stagePositions?.length) {
        const sweepIdx = Math.floor(elapsed * 6.0) % this.stagePositions.length;
        this._tempVec.copy(this.stagePositions[sweepIdx]).divideScalar(1.24);
        this.brainPulseOrigin.lerp(this._tempVec, Math.min(1, dt * 8.0));
      }
      this.brainAssembly.update(elapsed, this.brainPulseOrigin, this.brainPulseAge, brainEnergy);
    }
    this.brainPulseAge = Math.min(this.brainPulseAge + dt, 10.0);

    for (let idx = 0; idx < this.orbitalRings.length; idx += 1) {
      const ring = this.orbitalRings[idx];
      const dir = idx % 2 === 0 ? 1 : -1;
      ring.mesh.scale.setScalar(mix.ringSpread * (1 + cascade * 0.035));
      ring.mesh.rotation.y = elapsed * (0.24 + idx * 0.11) * dir;
      ring.mesh.rotation.x = ring.tiltX + Math.sin(elapsed * 0.35 + idx) * 0.07;
      if (ring.mat?.uniforms) {
        ring.mat.uniforms.uTime.value = elapsed;
        ring.mat.uniforms.uActivity.value = THREE.MathUtils.clamp(0.42 + pMix * 0.38 + cascade * 0.82, 0, 1.5);
        ring.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(ring.baseOpacity + cascade * 0.3, 0.1, 0.95);
      }
    }

    // Rim light intensity
    this.rimLight.intensity = mix.rimIntensity + cascade * 2.2;

    // Cortical Pipeline Spine (AxonalConduit shader) & Streaming Action-Potential Packets
    const pipelineScale = THREE.MathUtils.lerp(mix.coreScale, 1.06, pMix * 0.82);
    this.pipelineGroup.scale.setScalar(pipelineScale);
    this.pipelineGroup.rotation.y = this.coreGroup.rotation.y;
    this.pipelineGroup.position.set(coreX, coreY, 0);

    if (this.pipelineTubeMat?.uniforms) {
      this.pipelineTubeMat.uniforms.uTime.value = this.spineFlowTime;
      this.pipelineTubeMat.uniforms.uActive.value = THREE.MathUtils.clamp(0.2 + pMix * 0.9 + cascade * 0.68, 0, 1.5);
      this.pipelineTubeMat.uniforms.uSpeed.value = 1.25 + pMix * 0.55 + cascade * 1.65;
      this.pipelineTubeMat.uniforms.uOpacity.value = THREE.MathUtils.clamp(0.24 + pMix * 0.6 + cascade * 0.22, 0.1, 0.96);
    }

    for (let i = 0; i < this.pipelinePylons.length; i += 1) {
      const pylon = this.pipelinePylons[i];
      const isStageActive = pylon.index === this.activePipelineStage;
      const targetScale = (0.72 + pMix * 0.58) * (isStageActive ? 1.42 : 1.0) * (1 + cascade * 0.12);
      pylon.group.scale.setScalar(targetScale);
      pylon.group.rotation.y = elapsed * 0.6 + pylon.index * 0.5;
      pylon.mat.emissiveIntensity = (isStageActive ? 1.95 : 0.28 + pMix * 0.72) + cascade * 0.85;
      if (pylon.collarMat?.uniforms) {
        pylon.collarMat.uniforms.uTime.value = elapsed;
        pylon.collarMat.uniforms.uActivity.value = THREE.MathUtils.clamp(
          (isStageActive ? 1.15 : 0.28 + pMix * 0.5) + cascade * 0.72,
          0,
          1.5
        );
        pylon.collarMat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
          (isStageActive ? 0.94 : 0.24 + pMix * 0.48) + cascade * 0.26,
          0.1,
          0.98
        );
      }
    }

    for (let i = 0; i < this.packetCount; i += 1) {
      const u = (i / this.packetCount + this.packetPhase) % 1;
      this.pipelineCurve.getPointAt(u, this._tempVec);
      this._dummy.position.copy(this._tempVec);
      const packetScale = (0.45 + pMix * 0.88 + cascade * 0.22) * (0.85 + 0.25 * Math.sin(elapsed * 4 + i));
      this._dummy.scale.setScalar(packetScale);
      this._dummy.rotation.set(elapsed + i, elapsed * 1.4, 0);
      this._dummy.updateMatrix();
      this.packetMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.packetMesh.instanceMatrix.needsUpdate = true;

    // Swarm Neuron Soma Spheres, Synaptic Halo Rings & Dendritic Tethers
    this.swarmGroup.rotation.y = this.coreGroup.rotation.y;
    this.swarmGroup.position.set(coreX, coreY, 0);

    // Tuck & soften swarm somas in Chapter 1 when swarmSpread < 0.35 to preserve hero headline legibility
    const tuckT = sSpread < 0.35 ? THREE.MathUtils.clamp((0.35 - sSpread) / 0.16, 0, 1) : 0;

    const tetherPosAttr = this.swarmTetherGeo?.getAttribute('position');
    const tetherColAttr = this.swarmTetherGeo?.getAttribute('color');
    const tetherPosArr = tetherPosAttr?.array;
    const tetherColArr = tetherColAttr?.array;

    for (let idx = 0; idx < this.swarmNodes.length; idx += 1) {
      const node = this.swarmNodes[idx];
      const ax = node.stagePos.x * pipelineScale;
      const ay = node.stagePos.y * pipelineScale;
      const az = node.stagePos.z * pipelineScale;

      const radialScale = 0.24 + sSpread * 0.88;
      const bobY = Math.sin(elapsed * 0.95 + idx * 0.8) * 0.085;
      const swayX = Math.cos(elapsed * 0.55 + idx * 1.1) * 0.048 * sSpread;
      const swayZ = Math.sin(elapsed * 0.62 + idx * 0.9) * 0.048 * sSpread;

      let nx = ax + node.deltaPos.x * radialScale + swayX;
      const ny = ay + node.deltaPos.y * radialScale + bobY;
      const nz = az + node.deltaPos.z * radialScale + swayZ;

      if (tuckT > 0) {
        if (nx < 0) {
          nx *= 1 - 0.52 * tuckT;
        }
        nx += 0.36 * tuckT;
      }

      node.mesh.position.set(nx, ny, nz);
      node.mesh.rotation.y = elapsed * 0.42 + idx * 0.4;
      node.mesh.rotation.x = Math.sin(elapsed * 0.35 + idx) * 0.28;

      const isHovered = this.hoveredNode?.entity?.id === node.entity.id;
      const isSelected = this.selectedEntityId === node.entity.id;
      const highlight = isHovered || isSelected;
      const isBot = node.entity.kind === 'bot';
      const kindScale = isBot ? 1.12 : 1.0;
      const tuckScale = 1 - 0.38 * tuckT;
      const targetBeaconScale = (0.76 + sSpread * 0.36) * kindScale * tuckScale * (highlight ? 1.42 : 1.0);
      node.mesh.scale.setScalar(targetBeaconScale);

      if (node.mat?.uniforms) {
        node.mat.uniforms.uTime.value = elapsed;
        node.mat.uniforms.uActivity.value = THREE.MathUtils.clamp(
          (isBot ? 0.44 : 0.26) + sSpread * 0.42 + (highlight ? 0.65 : 0) + cascade * 0.62,
          0,
          1.5
        );
        node.mat.uniforms.uSelected.value = THREE.MathUtils.damp(
          node.mat.uniforms.uSelected.value,
          highlight ? 1.0 : 0.0,
          8.0,
          dt
        );
        node.mat.uniforms.uOpacity.value = highlight ? 0.98 : 0.92 * (1 - 0.48 * tuckT);
      }

      if (node.haloMesh && node.haloMat?.uniforms) {
        node.haloMesh.rotation.z = elapsed * (0.55 + idx * 0.03);
        node.haloMat.uniforms.uTime.value = elapsed;
        node.haloMat.uniforms.uActivity.value = THREE.MathUtils.clamp(
          (isBot ? 0.55 : 0.34) + sSpread * 0.42 + (highlight ? 0.72 : 0) + cascade * 0.78,
          0,
          1.5
        );
        node.haloMat.uniforms.uOpacity.value = highlight
          ? 0.96
          : THREE.MathUtils.clamp((node.baseHaloOpacity + cascade * 0.28) * (1 - 0.65 * tuckT), 0.08, 0.96);
      }

      if (tetherPosArr && tetherColArr) {
        const baseOffset = idx * 6;
        tetherPosArr[baseOffset] = ax;
        tetherPosArr[baseOffset + 1] = ay;
        tetherPosArr[baseOffset + 2] = az;
        tetherPosArr[baseOffset + 3] = nx;
        tetherPosArr[baseOffset + 4] = ny;
        tetherPosArr[baseOffset + 5] = nz;

        const tetherDamp = 1 - 0.64 * tuckT;
        const cascadeBoost = 1 + cascade * 0.55;
        if (highlight) {
          tetherColArr[baseOffset] = 1.0;
          tetherColArr[baseOffset + 1] = 0.48;
          tetherColArr[baseOffset + 2] = 0.48;
          tetherColArr[baseOffset + 3] = 1.0;
          tetherColArr[baseOffset + 4] = 0.68;
          tetherColArr[baseOffset + 5] = 0.68;
        } else if (isBot) {
          const bGlow = (0.35 + sSpread * 0.45) * tetherDamp * cascadeBoost;
          tetherColArr[baseOffset] = 0.95 * bGlow;
          tetherColArr[baseOffset + 1] = 0.16 * bGlow;
          tetherColArr[baseOffset + 2] = 0.18 * bGlow;
          tetherColArr[baseOffset + 3] = 1.0 * bGlow;
          tetherColArr[baseOffset + 4] = 0.25 * bGlow;
          tetherColArr[baseOffset + 5] = 0.25 * bGlow;
        } else {
          const sGlow = (0.24 + sSpread * 0.38) * tetherDamp * cascadeBoost;
          tetherColArr[baseOffset] = 0.85 * sGlow;
          tetherColArr[baseOffset + 1] = 0.04 * sGlow;
          tetherColArr[baseOffset + 2] = 0.06 * sGlow;
          tetherColArr[baseOffset + 3] = 0.9 * sGlow;
          tetherColArr[baseOffset + 4] = 0.12 * sGlow;
          tetherColArr[baseOffset + 5] = 0.14 * sGlow;
        }
      }
    }
    if (tetherPosAttr) {
      tetherPosAttr.needsUpdate = true;
    }
    if (tetherColAttr) {
      tetherColAttr.needsUpdate = true;
    }

    // Bubblewrap & Obscura V8 Ellipsoidal Containment Lattice
    const cMix = mix.cageMix;
    this.cageGroup.rotation.y = this.coreGroup.rotation.y - elapsed * 0.08;
    this.cageGroup.rotation.z = Math.sin(elapsed * 0.18) * 0.09;
    this.cageGroup.position.set(coreX, coreY, 0);
    this.cageGroup.scale.setScalar(Math.max(1.0, mix.coreScale * 0.98) + cMix * 0.16);
    this.cageWireMat.opacity = 0.08 + cMix * 0.56 + cascade * 0.12;
    this.cageShaderMat.uniforms.uTime.value = elapsed;
    this.cageShaderMat.uniforms.uOpacity.value = 0.06 + cMix * 0.52 + cascade * 0.14;

    // Instanced Ember Field
    for (let i = 0; i < this.emberCount; i += 1) {
      const e = this.emberData[i];
      const yFloat = ((e.y + elapsed * e.speed + 5.5) % 11.0) - 5.5;
      const driftX = e.x + Math.sin(elapsed * 0.4 + e.phase) * 0.22;
      this._dummy.position.set(driftX, yFloat, e.z);
      this._dummy.scale.setScalar(e.scale * (0.85 + 0.2 * Math.sin(elapsed * 2 + e.phase)));
      this._dummy.rotation.set(elapsed * 0.5, elapsed * 0.7, 0);
      this._dummy.updateMatrix();
      this.emberMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.emberMesh.instanceMatrix.needsUpdate = true;
    this.emberMesh.rotation.y = this.pointerParallax.x * 0.12;
    this.emberMesh.rotation.x = this.pointerParallax.y * 0.1;
  }

  /**
   * Advances damped camera interpolation, updates 3D meshes, runs raycast inspection,
   * and renders the frame.
   * @param {number} dt - Clamped delta time in seconds.
   * @param {number} elapsed - Total elapsed time in seconds.
   * @returns {void}
   */
  renderFrame(dt, elapsed) {
    const dampLambda = 4.6;
    const target = this.targetMix || this.currentMix;

    this.currentMix.coreScale = THREE.MathUtils.damp(this.currentMix.coreScale, target.coreScale, dampLambda, dt);
    this.currentMix.ringSpread = THREE.MathUtils.damp(this.currentMix.ringSpread, target.ringSpread, dampLambda, dt);
    this.currentMix.pipelineMix = THREE.MathUtils.damp(this.currentMix.pipelineMix, target.pipelineMix, dampLambda, dt);
    this.currentMix.swarmSpread = THREE.MathUtils.damp(this.currentMix.swarmSpread, target.swarmSpread, dampLambda, dt);
    this.currentMix.cageMix = THREE.MathUtils.damp(this.currentMix.cageMix, target.cageMix, dampLambda, dt);
    this.currentMix.rimIntensity = THREE.MathUtils.damp(this.currentMix.rimIntensity, target.rimIntensity, dampLambda, dt);

    const camGoalX = this.cameraTarget.x + this.pointerParallax.x;
    const camGoalY = this.cameraTarget.y + this.pointerParallax.y;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camGoalX, 3.8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camGoalY, 3.8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.cameraTarget.z, 3.8, dt);

    this.lookAtCurrent.x = THREE.MathUtils.damp(this.lookAtCurrent.x, this.lookAtTarget.x, 4.2, dt);
    this.lookAtCurrent.y = THREE.MathUtils.damp(this.lookAtCurrent.y, this.lookAtTarget.y, 4.2, dt);
    this.lookAtCurrent.z = THREE.MathUtils.damp(this.lookAtCurrent.z, this.lookAtTarget.z, 4.2, dt);
    this.camera.lookAt(this.lookAtCurrent);

    this.applyWorldMix(dt, elapsed);

    if (this.pointerClient.dirty && this.swarmMeshes.length > 0) {
      this.pointerClient.dirty = false;
      this.performRaycast();
    }

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Performs pointer raycasting against the Swarm Constellation neuron soma beacons
   * and fires `onHoverNode` whenever the hovered beacon changes or moves.
   * @returns {void}
   */
  performRaycast() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.swarmMeshes, false);
    const hitMesh = hits.length > 0 ? hits[0].object : null;
    const nextNode = hitMesh ? hitMesh.userData : null;

    if (nextNode !== this.hoveredNode || nextNode) {
      this.hoveredNode = nextNode;
      this.onHoverNode(nextNode?.entity || null, this.pointerClient.x, this.pointerClient.y);
    }
  }

  /**
   * Recursively disposes geometries, materials, and textures within an Object3D subtree.
   * @param {THREE.Object3D} root - Root object whose GPU resources should be freed.
   * @returns {void}
   */
  disposeObject3D(root) {
    if (!root) {
      return;
    }
    root.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          for (const key of Object.keys(mat)) {
            const val = mat[key];
            if (val && typeof val === 'object' && typeof val.dispose === 'function') {
              val.dispose();
            }
          }
          mat.dispose();
        });
      }
    });
  }

  /**
   * Stops the animation loop, removes DOM listeners, frees all Three.js geometries,
   * materials, textures, and disposes the WebGLRenderer to prevent VRAM leaks.
   * @returns {void}
   */
  dispose() {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.stopLoop();

    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('click', this._onPointerClick);
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored);

    this.brainAssembly?.dispose();
    this.disposeObject3D(this.scene);
    this.renderer.dispose();
  }
}

/**
 * Splits a display heading's text into masked word spans for staggered entrance reveals
 * while keeping the original `aria-label` intact for assistive technologies.
 * @param {HTMLElement} heading - Target heading element containing `.sc-split-heading`.
 * @returns {Array<HTMLElement>} Array of inner `.sc-word` spans to animate.
 */
function splitHeadlineWords(heading) {
  if (!heading) {
    return [];
  }
  const text = (heading.textContent || '').trim();
  if (!heading.getAttribute('aria-label')) {
    heading.setAttribute('aria-label', text);
  }
  const words = text.split(/\s+/).filter(Boolean);
  heading.textContent = '';

  const wordSpans = [];
  words.forEach((word, index) => {
    const mask = document.createElement('span');
    mask.className = 'sc-word-mask';
    mask.setAttribute('aria-hidden', 'true');

    const inner = document.createElement('span');
    inner.className = 'sc-word';
    inner.textContent = word;

    mask.appendChild(inner);
    heading.appendChild(mask);
    if (index < words.length - 1) {
      heading.appendChild(document.createTextNode(' '));
    }
    wordSpans.push(inner);
  });

  return wordSpans;
}

/**
 * Initializes the pointer-fine desktop custom cursor (`#scCursorDot` and `#scCursorRing`)
 * using `gsap.quickTo` for GPU-composited `transform` tracking.
 * Automatically aborts on coarse touch devices or when `prefers-reduced-motion` is enabled.
 * @param {boolean} reducedMotion - Whether reduced motion is active.
 * @returns {() => void} Cleanup function removing cursor event listeners.
 */
function initCustomCursor(reducedMotion) {
  const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const gsap = window.gsap;
  if (reducedMotion || !finePointer || !gsap) {
    return () => {};
  }

  const dot = document.getElementById('scCursorDot');
  const ring = document.getElementById('scCursorRing');
  if (!dot || !ring) {
    return () => {};
  }

  const moveDotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' });
  const moveDotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
  const moveRingX = gsap.quickTo(ring, 'x', { duration: 0.34, ease: 'power3.out' });
  const moveRingY = gsap.quickTo(ring, 'y', { duration: 0.34, ease: 'power3.out' });

  let visible = false;
  const onMove = (event) => {
    if (!visible) {
      visible = true;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    }
    moveDotX(event.clientX);
    moveDotY(event.clientY);
    moveRingX(event.clientX);
    moveRingY(event.clientY);

    const interactive = event.target?.closest?.('a, button, [role="tab"]');
    document.body.classList.toggle('sc-cursor-hover', Boolean(interactive));
  };

  const onLeave = () => {
    visible = false;
    dot.style.opacity = '0';
    ring.style.opacity = '0';
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave);

  return () => {
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('mouseleave', onLeave);
  };
}

/**
 * Initializes GPU-composited magnetic hover attraction (`transform: translate3d`)
 * on `.sc-magnetic` controls for fine pointers with motion enabled.
 * @param {boolean} reducedMotion - Whether reduced motion is active.
 * @returns {() => void} Cleanup function removing pointer listeners.
 */
function initMagneticButtons(reducedMotion) {
  const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const gsap = window.gsap;
  if (reducedMotion || !finePointer || !gsap) {
    return () => {};
  }

  const elements = Array.from(document.querySelectorAll('.sc-magnetic'));
  const cleanups = elements.map((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.38, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.38, ease: 'power3.out' });

    const onMove = (event) => {
      const rect = el.getBoundingClientRect();
      const offsetX = (event.clientX - (rect.left + rect.width / 2)) * 0.16;
      const offsetY = (event.clientY - (rect.top + rect.height / 2)) * 0.18;
      xTo(Math.max(-10, Math.min(10, offsetX)));
      yTo(Math.max(-8, Math.min(8, offsetY)));
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  });

  return () => cleanups.forEach((fn) => fn());
}

/**
 * Fetches live specialist agent configuration from `/api/config` and autonomous bot
 * roster from `/api/bots` with a strict timeout, falling back gracefully offline.
 * @returns {Promise<{live: boolean, specialists: Array<object>, bots: Array<object>}>} Resolved roster payload.
 */
async function fetchLiveTelemetry() {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3500);

  try {
    const [cfgRes, botsRes] = await Promise.all([
      fetch('/api/config', { signal: controller.signal, headers: { Accept: 'application/json' } }),
      fetch('/api/bots', { signal: controller.signal, headers: { Accept: 'application/json' } }),
    ]);

    if (!cfgRes.ok && !botsRes.ok) {
      throw new Error('API endpoints unavailable');
    }

    const cfgJson = cfgRes.ok ? await cfgRes.json() : null;
    const botsJson = botsRes.ok ? await botsRes.json() : null;

    const rawAgents = Array.isArray(cfgJson?.agents) && cfgJson.agents.length > 0 ? cfgJson.agents : DEFAULT_AGENTS;
    const rawBots = Array.isArray(botsJson?.bots) && botsJson.bots.length > 0 ? botsJson.bots : DEFAULT_BOTS;

    return {
      live: Boolean(cfgRes.ok || botsRes.ok),
      specialists: rawAgents.map((a) => normalizeEntity(a, 'specialist')),
      bots: rawBots.map((b) => normalizeEntity(b, 'bot')),
    };
  } catch {
    return {
      live: false,
      specialists: DEFAULT_AGENTS.map((a) => normalizeEntity(a, 'specialist')),
      bots: DEFAULT_BOTS.map((b) => normalizeEntity(b, 'bot')),
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Renders the Chapter 3 swarm cards, wires filter tabs (`all`, `specialist`, `bot`),
 * and binds selection into `#swarmInspectorCard` and the 3D `KryzenScrollWorld`.
 * @param {object} params - Roster state and world reference.
 * @param {Array<object>} params.entities - Initial unified specialists and bots list.
 * @param {KryzenScrollWorld|null} params.world - Active 3D world instance or null.
 * @returns {{selectEntity: (entity: object) => void, setEntities: (nextEntities: Array<object>) => void}} Swarm UI controller.
 */
function setupSwarmUI({ entities: initialList, world }) {
  const grid = document.getElementById('swarmRosterGrid');
  const tabs = Array.from(document.querySelectorAll('[data-swarm-filter]'));
  const inspectorKind = document.getElementById('inspectorKind');
  const inspectorStage = document.getElementById('inspectorStage');
  const inspectorName = document.getElementById('inspectorName');
  const inspectorRole = document.getElementById('inspectorRole');
  const inspectorDesc = document.getElementById('inspectorDesc');
  const inspectorModel = document.getElementById('inspectorModel');
  const inspectorBoundary = document.getElementById('inspectorBoundary');
  const inspectorChips = document.getElementById('inspectorChips');
  const inspectorOpenLink = document.getElementById('inspectorOpenLink');

  let entities = Array.isArray(initialList) ? [...initialList] : [];
  let activeFilter = 'all';
  let selectedId = entities[0]?.id || '';

  /**
   * Populates the right-hand sticky inspector panel with the chosen unit's telemetry.
   * @param {object} entity - Selected normalized specialist or bot.
   * @returns {void}
   */
  const selectEntity = (entity) => {
    if (!entity) {
      return;
    }
    selectedId = entity.id;
    world?.setSelectedEntity(entity.id);

    if (inspectorKind) {
      inspectorKind.textContent = entity.kind === 'bot' ? 'AUTONOMOUS BOT' : 'SPECIALIST';
    }
    if (inspectorStage) {
      inspectorStage.textContent = entity.stage.toUpperCase();
    }
    if (inspectorName) {
      inspectorName.textContent = entity.name;
    }
    if (inspectorRole) {
      inspectorRole.textContent = entity.role;
    }
    if (inspectorDesc) {
      inspectorDesc.textContent = entity.description;
    }
    if (inspectorModel) {
      inspectorModel.textContent = entity.model;
    }
    if (inspectorBoundary) {
      inspectorBoundary.textContent = entity.boundary;
    }
    if (inspectorOpenLink) {
      inspectorOpenLink.href = entity.kind === 'bot' ? '/#bots' : '/#mesh';
      const labelSpan = inspectorOpenLink.querySelector('span');
      if (labelSpan) {
        labelSpan.textContent = entity.kind === 'bot' ? 'Open in Bots Studio' : 'Open in Mesh';
      }
    }
    if (inspectorChips) {
      const chips = [...entity.tools, ...entity.routines];
      inspectorChips.innerHTML =
        chips.length > 0
          ? chips.map((chip) => `<span class="sc-chip">${escapeHtml(chip)}</span>`).join('')
          : '<span class="sc-chip">sandbox-default</span>';
    }

    if (grid) {
      grid.querySelectorAll('.sc-swarm-card').forEach((card) => {
        card.classList.toggle('is-selected', card.dataset.entityId === selectedId);
      });
    }
  };

  /**
   * Re-renders the swarm roster grid according to the active category tab.
   * @returns {void}
   */
  const renderGrid = () => {
    if (!grid) {
      return;
    }
    const filtered =
      activeFilter === 'all' ? entities : entities.filter((item) => item.kind === activeFilter);

    grid.innerHTML = filtered
      .map((item) => {
        const selectedClass = item.id === selectedId ? ' is-selected' : '';
        const footRight =
          item.routines.length > 0
            ? `${item.routines.length} routine${item.routines.length > 1 ? 's' : ''}`
            : `${item.tools.length} tools`;
        return `
          <button type="button" class="sc-swarm-card${selectedClass}" data-entity-id="${escapeHtml(item.id)}">
            <div class="sc-swarm-card-head">
              <span class="sc-swarm-card-kind">${item.kind === 'bot' ? 'BOT' : 'SPECIALIST'}</span>
              <span class="sc-swarm-card-stage">${escapeHtml(item.stage)}</span>
            </div>
            <h3 class="sc-swarm-card-title">${escapeHtml(item.name)}</h3>
            <p class="sc-swarm-card-role">${escapeHtml(item.role)}</p>
            <div class="sc-swarm-card-foot">
              <span>${escapeHtml(item.model)}</span>
              <span>${escapeHtml(footRight)}</span>
            </div>
          </button>
        `;
      })
      .join('');

    grid.querySelectorAll('.sc-swarm-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = entities.find((item) => item.id === btn.dataset.entityId);
        if (found) {
          selectEntity(found);
        }
      });
    });
  };

  /**
   * Replaces the displayed entity roster (e.g. after live API hydration) without
   * duplicating filter tab listeners.
   * @param {Array<object>} nextEntities - Updated normalized entities list.
   * @returns {void}
   */
  const setEntities = (nextEntities) => {
    if (!Array.isArray(nextEntities) || nextEntities.length === 0) {
      return;
    }
    entities = [...nextEntities];
    const current = entities.find((item) => item.id === selectedId) || entities[0];
    renderGrid();
    if (current) {
      selectEntity(current);
    }
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeFilter = tab.dataset.swarmFilter || 'all';
      tabs.forEach((t) => {
        const isOn = t === tab;
        t.classList.toggle('is-active', isOn);
        t.setAttribute('aria-selected', String(isOn));
      });
      renderGrid();
    });
  });

  renderGrid();
  if (entities[0]) {
    selectEntity(entities[0]);
  }

  return { selectEntity, setEntities };
}

/**
 * Wires the Chapter 2 interactive 8-stage execution rail to the telemetry readout card
 * and synchronizes the selected pylon index with the 3D scene.
 * @param {KryzenScrollWorld|null} world - Active 3D world instance or null.
 * @returns {void}
 */
function setupPipelineRail(world) {
  const list = document.getElementById('pipelineStageList');
  const codeEl = document.getElementById('activeStageCode');
  const gateEl = document.getElementById('activeStageGate');
  const descEl = document.getElementById('activeStageDesc');
  if (!list) {
    return;
  }

  const items = Array.from(list.querySelectorAll('.sc-stage-item'));
  const activate = (idx) => {
    const stage = PIPELINE_STAGES[idx] || PIPELINE_STAGES[0];
    items.forEach((item, i) => item.classList.toggle('is-active', i === stage.index));
    if (codeEl) {
      codeEl.textContent = stage.code;
    }
    if (gateEl) {
      gateEl.textContent = stage.gate;
    }
    if (descEl) {
      descEl.textContent = stage.description;
    }
    world?.setActivePipelineStage(stage.index);
  };

  items.forEach((item) => {
    const btn = item.querySelector('.sc-stage-btn');
    btn?.addEventListener('click', () => activate(Number(item.dataset.index || 0)));
  });
}

/**
 * Initializes Lenis smooth scrolling synchronized with GSAP ScrollTrigger,
 * drives the 3D world scroll ledger, updates top chapter navigation indicators,
 * and triggers GPU-composited `cubic-bezier(0.22, 1, 0.36, 1)` masked word and
 * element entrance reveals.
 * @param {KryzenScrollWorld|null} world - Active 3D world instance or null.
 * @param {boolean} reducedMotion - Whether reduced motion is active.
 * @returns {() => void} Teardown function destroying Lenis, GSAP ticker hook, and triggers.
 */
function initSmoothScrollAndTriggers(world, reducedMotion) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const progressBar = document.getElementById('scrollProgressBar');
  const hudChapterLabel = document.getElementById('hudChapterLabel');
  const navLinks = Array.from(document.querySelectorAll('.sc-nav-link'));
  const chapters = Array.from(document.querySelectorAll('.sc-chapter'));

  const chapterTitles = [
    '01 / NEURAL CORE',
    '02 / 0-100 PIPELINE',
    '03 / SWARM ROSTER',
    '04 / SANDBOX V8',
    '05 / LAUNCH HUB',
  ];

  /**
   * Updates active nav link and HUD label for a given chapter index.
   * @param {number} index - Active chapter index (`0..4`).
   * @returns {void}
   */
  const setActiveChapter = (index) => {
    const safeIdx = Math.max(0, Math.min(chapters.length - 1, index));
    navLinks.forEach((link, idx) => link.classList.toggle('is-active', idx === safeIdx));
    if (hudChapterLabel && chapterTitles[safeIdx]) {
      hudChapterLabel.textContent = chapterTitles[safeIdx];
    }
  };

  // Split display headings cleanly while preserving aria-label
  const splitHeadings = Array.from(document.querySelectorAll('.sc-split-heading'));
  const headingWordsMap = new Map();
  splitHeadings.forEach((h) => {
    headingWordsMap.set(h, splitHeadlineWords(h));
  });

  /**
   * Reveals all masked headline words and staggered `.sc-reveal` nodes within a chapter
   * using GPU-composited `transform` and `opacity` transitions.
   * @param {HTMLElement} chapter - Target chapter section element.
   * @returns {void}
   */
  const revealChapter = (chapter) => {
    if (!chapter) {
      return;
    }
    const heading = chapter.querySelector('.sc-split-heading');
    const words = heading ? headingWordsMap.get(heading) || [] : [];
    const reveals = Array.from(chapter.querySelectorAll('.sc-reveal'));

    words.forEach((word, i) => {
      word.style.setProperty('--reveal-delay', `${Math.min(i * 42, 320)}ms`);
      word.classList.add('is-revealed');
    });
    reveals.forEach((el, i) => {
      el.style.setProperty('--reveal-delay', `${80 + Math.min(i * 65, 360)}ms`);
      el.classList.add('is-revealed');
    });
  };

  let lenis = null;
  let tickerFn = null;
  let heroRaf = 0;
  const triggers = [];

  if (!reducedMotion && gsap && ScrollTrigger) {
    document.documentElement.classList.add('sc-motion-ready');
    gsap.registerPlugin(ScrollTrigger);

    lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
    });

    lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    tickerFn = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    // Master scrub trigger driving 3D camera + progress bar
    const masterTrigger = ScrollTrigger.create({
      trigger: '#scMain',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        if (progressBar) {
          progressBar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
        }
        world?.updateFromScroll(self.progress);
      },
    });
    triggers.push(masterTrigger);

    // Per-chapter active tracking & GPU-composited editorial entrance choreography
    chapters.forEach((chapter, idx) => {
      const chTrigger = ScrollTrigger.create({
        trigger: chapter,
        start: 'top 52%',
        end: 'bottom 52%',
        onEnter: () => setActiveChapter(idx),
        onEnterBack: () => setActiveChapter(idx),
      });
      triggers.push(chTrigger);

      if (idx === 0) {
        heroRaf = window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => revealChapter(chapter));
        });
      } else {
        const revealTrigger = ScrollTrigger.create({
          trigger: chapter,
          start: 'top 78%',
          once: true,
          onEnter: () => revealChapter(chapter),
        });
        triggers.push(revealTrigger);
      }
    });
  } else {
    // Reduced-motion or no-GSAP native scroll listener for progress & static 3D state
    chapters.forEach((chapter) => revealChapter(chapter));
    const onNativeScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      if (progressBar) {
        progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      let activeIdx = 0;
      const mid = window.innerHeight * 0.45;
      chapters.forEach((ch, idx) => {
        const rect = ch.getBoundingClientRect();
        if (rect.top <= mid) {
          activeIdx = idx;
        }
      });
      setActiveChapter(activeIdx);
      world?.updateFromScroll(progress, activeIdx);
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    triggers.push({ kill: () => window.removeEventListener('scroll', onNativeScroll) });
  }

  // Smooth chapter jump anchor links
  const jumpLinks = Array.from(document.querySelectorAll('[data-chapter-jump]'));
  const onJumpClick = (event) => {
    const anchor = event.currentTarget;
    const targetId = anchor.getAttribute('data-chapter-jump');
    const targetEl = targetId ? document.getElementById(targetId) : null;
    if (!targetEl) {
      return;
    }
    event.preventDefault();
    if (lenis && !reducedMotion) {
      lenis.scrollTo(targetEl, { offset: 0 });
    } else {
      targetEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };
  jumpLinks.forEach((link) => link.addEventListener('click', onJumpClick));

  return () => {
    if (heroRaf) {
      window.cancelAnimationFrame(heroRaf);
    }
    jumpLinks.forEach((link) => link.removeEventListener('click', onJumpClick));
    triggers.forEach((t) => t?.kill?.());
    if (gsap && tickerFn) {
      gsap.ticker.remove(tickerFn);
    }
    lenis?.destroy?.();
  };
}

/**
 * Dismisses the `#scPreloader` Obsidian Curtain using a fast GPU-composited exit
 * (~0.5s total) with a strict `<= 650ms` failsafe timeout so interaction is never
 * blocked, and immediately skips when `prefers-reduced-motion: reduce` is active.
 * @param {boolean} reducedMotion - Whether reduced motion is active.
 * @returns {() => void} Cleanup function cancelling pending preloader timers.
 */
function dismissPreloader(reducedMotion) {
  const preloader = document.getElementById('scPreloader');
  if (!preloader) {
    return () => {};
  }

  if (reducedMotion) {
    preloader.classList.add('is-done');
    preloader.hidden = true;
    return () => {};
  }

  const statusEl = document.getElementById('scPreloaderStatus');
  let finished = false;

  const finalize = () => {
    if (finished) {
      return;
    }
    finished = true;
    preloader.classList.add('is-done');
    preloader.hidden = true;
  };

  const liftTimer = window.setTimeout(() => {
    if (statusEl) {
      statusEl.textContent = 'LOCKED';
    }
    preloader.classList.add('is-done');
  }, 180);

  const hideTimer = window.setTimeout(finalize, 600);
  const failsafeTimer = window.setTimeout(finalize, 640);

  return () => {
    window.clearTimeout(liftTimer);
    window.clearTimeout(hideTimer);
    window.clearTimeout(failsafeTimer);
  };
}

/**
 * Bootstraps the K.R.Y.Z.E.N 3D Scroll-World Showcase, initializes WebGL with
 * fallback handling, wires the Neural Cascade trigger button and telemetry API
 * fetches, and registers full pagehide cleanup.
 * @returns {Promise<void>}
 */
export async function bootstrapShowcase() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('showcaseCanvas');
  const tooltip = document.getElementById('swarmTooltip');
  const tooltipKind = document.getElementById('swarmTooltipKind');
  const tooltipStage = document.getElementById('swarmTooltipStage');
  const tooltipName = document.getElementById('swarmTooltipName');
  const tooltipRole = document.getElementById('swarmTooltipRole');
  const hudCoreState = document.getElementById('hudCoreState');
  const hudRaycastState = document.getElementById('hudRaycastState');
  const cascadeBtn = document.getElementById('scCascadeBtn');

  let world = null;
  let selectSwarmEntity = () => {};
  let cascadeUiTimer = 0;

  /**
   * Positions and updates `#swarmTooltip` when a 3D beacon is hovered via raycaster.
   * @param {object|null} entity - Hovered beacon entity or null when cleared.
   * @param {number} clientX - Pointer viewport X coordinate.
   * @param {number} clientY - Pointer viewport Y coordinate.
   * @returns {void}
   */
  const handleHoverNode = (entity, clientX, clientY) => {
    if (!tooltip) {
      return;
    }
    if (!entity) {
      tooltip.hidden = true;
      if (hudRaycastState) {
        hudRaycastState.textContent = 'STANDBY';
      }
      return;
    }

    if (tooltipKind) {
      tooltipKind.textContent = entity.kind === 'bot' ? 'AUTONOMOUS BOT' : 'SPECIALIST';
    }
    if (tooltipStage) {
      tooltipStage.textContent = entity.stage.toUpperCase();
    }
    if (tooltipName) {
      tooltipName.textContent = entity.name;
    }
    if (tooltipRole) {
      tooltipRole.textContent = entity.role;
    }
    if (hudRaycastState) {
      hudRaycastState.textContent = entity.name.toUpperCase();
    }

    const offsetX = Math.min(clientX + 18, Math.max(window.innerWidth - 296, 12));
    const offsetY = Math.min(clientY + 18, Math.max(window.innerHeight - 150, 12));
    tooltip.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
    tooltip.hidden = false;
  };

  try {
    world = new KryzenScrollWorld(canvas, {
      reducedMotion,
      onHoverNode: handleHoverNode,
      onSelectNode: (entity) => {
        selectSwarmEntity(entity);
      },
      onContextChange: (lost) => {
        document.documentElement.classList.toggle('webgl-fallback', lost);
        document.documentElement.classList.toggle('webgl-ready', !lost);
        if (hudCoreState) {
          hudCoreState.textContent = lost ? 'POSTER FALLBACK' : reducedMotion ? 'STATIC FRAME' : 'ACTIVE · 60FPS';
        }
      },
    });
    document.documentElement.classList.add('webgl-ready');
    if (hudCoreState) {
      hudCoreState.textContent = reducedMotion ? 'STATIC FRAME' : 'ACTIVE · 60FPS';
    }
  } catch {
    document.documentElement.classList.add('webgl-fallback');
    if (hudCoreState) {
      hudCoreState.textContent = 'POSTER FALLBACK';
    }
  }

  const cleanupPreloader = dismissPreloader(reducedMotion);
  setupPipelineRail(world);
  const cleanupScroll = initSmoothScrollAndTriggers(world, reducedMotion);
  const cleanupCursor = initCustomCursor(reducedMotion);
  const cleanupMagnetic = initMagneticButtons(reducedMotion);

  const onCascadeClick = () => {
    world?.triggerNeuralCascade(1.35);
    if (cascadeBtn) {
      cascadeBtn.classList.add('is-firing');
    }
    if (hudCoreState && !document.documentElement.classList.contains('webgl-fallback')) {
      hudCoreState.textContent = 'CASCADE · FIRING';
    }
    window.clearTimeout(cascadeUiTimer);
    cascadeUiTimer = window.setTimeout(() => {
      cascadeBtn?.classList.remove('is-firing');
      if (hudCoreState && !document.documentElement.classList.contains('webgl-fallback')) {
        hudCoreState.textContent = reducedMotion ? 'STATIC FRAME' : 'ACTIVE · 60FPS';
      }
    }, 460);
  };
  cascadeBtn?.addEventListener('click', onCascadeClick);

  const initialEntities = [
    ...DEFAULT_AGENTS.map((a) => normalizeEntity(a, 'specialist')),
    ...DEFAULT_BOTS.map((b) => normalizeEntity(b, 'bot')),
  ];
  const swarmUI = setupSwarmUI({ entities: initialEntities, world });
  selectSwarmEntity = swarmUI.selectEntity;

  // Pause WebGL render loop cleanly when browser tab is hidden
  const onVisibilityChange = () => {
    world?.setPaused(document.hidden);
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Cleanly dispose WebGL VRAM, GSAP triggers, and Lenis on navigation/unload
  const onPageHide = () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    cascadeBtn?.removeEventListener('click', onCascadeClick);
    window.clearTimeout(cascadeUiTimer);
    cleanupPreloader();
    cleanupScroll();
    cleanupCursor();
    cleanupMagnetic();
    world?.dispose();
  };
  window.addEventListener('pagehide', onPageHide, { once: true });

  // Live API sync (updates counts, roster cards, and 3D swarm beacons without blocking initial paint)
  const telemetry = await fetchLiveTelemetry();
  const metricSpecialists = document.getElementById('metricSpecialists');
  const metricBots = document.getElementById('metricBots');
  const syncBadge = document.getElementById('swarmSyncBadge');

  if (metricSpecialists) {
    metricSpecialists.textContent = String(telemetry.specialists.length).padStart(2, '0');
  }
  if (metricBots) {
    metricBots.textContent = String(telemetry.bots.length);
  }
  if (syncBadge) {
    syncBadge.textContent = telemetry.live ? 'LIVE API SYNC' : 'OFFLINE SNAPSHOT';
  }

  const combined = [...telemetry.specialists, ...telemetry.bots];
  world?.updateSwarmEntities(combined);
  swarmUI.setEntities(combined);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      void bootstrapShowcase();
    });
  } else {
    void bootstrapShowcase();
  }
}
