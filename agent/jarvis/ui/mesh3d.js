/**
 * @fileoverview K.R.Y.Z.E.N Three.js WebGL 3D Brain Connectome & Spatial Agent Mesh.
 * Provides two self-contained, VRAM-safe 3D controllers imported strictly from
 * local vendored Three.js assets (`/assets/vendor/`) and `./brain3d.js`:
 *   1. `mountHomeHero3D(container)` — Asymmetric full-bleed Obsidian & Crimson
 *      3D Brain Connectome sculpture with sculpted cerebral hemispheres,
 *      cerebellum, brainstem, white-matter axonal tracts, GPU synaptic firing
 *      cloud, radial crimson floor halo + concentric synaptic horizon rings,
 *      14 orbiting Neuron Soma micro-nodes, and instanced ember sparks.
 *   2. `mountSpatialMesh3D(container, getState, onSelect)` — Interactive 3D Brain
 *      Connectome & Cortical Constellation with multi-point specular lighting,
 *      central translucent obsidian brain (`scale: 2.6`) revealing internal
 *      axonal tracts & thalamus core, Liquid Obsidian Ripple GLSL telemetry
 *      dais, 8 anatomical cortical stage hubs with 2x Retina-DPI HUD badges,
 *      14 interactive specialist Neuron Somas with `384x112` state-aware sprite
 *      badges, curved CatmullRom spine/thalamocortical/dendritic conduits with
 *      streaming action-potential packets, cortical shockwave integration,
 *      interactive `.mesh3d-hud` camera presets + stage jump chips, smooth
 *      `THREE.MathUtils.damp` camera glide, and drag-safe raycasting.
 */

import * as THREE from '/assets/vendor/three.module.js';
import { OrbitControls } from '/assets/vendor/OrbitControls.js';
import {
  createBrainCoreAssembly,
  computeBrainStagePositions,
  computeBrainAgentPosition,
  createNeuronSomaMaterial,
  createAxonalConduitMaterial,
  createSynapticHaloRingMaterial,
} from './brain3d.js';

/** @constant {number} STATUS_HEX_IDLE - Neutral obsidian zinc rim for idle nodes. */
const STATUS_HEX_IDLE = 0x52525b;
/** @constant {number} STATUS_HEX_ACTIVE - Bright crimson rim for running nodes. */
const STATUS_HEX_ACTIVE = 0xff2a2a;
/** @constant {number} STATUS_HEX_DONE - Warm coral-white rim for completed nodes. */
const STATUS_HEX_DONE = 0xff8a8a;
/** @constant {number} STATUS_HEX_SELECTED - Brilliant white highlight for selected nodes. */
const STATUS_HEX_SELECTED = 0xffffff;

/**
 * Default 8-stage pipeline definition matching `agent/jarvis/mesh.py` and `journey.js`.
 * @type {ReadonlyArray<{id: string, label: string, pct: number}>}
 */
const DEFAULT_STAGES = Object.freeze([
  { id: 'start', label: 'Start', pct: 0 },
  { id: 'discover', label: 'Discover', pct: 15 },
  { id: 'plan', label: 'Plan', pct: 30 },
  { id: 'design', label: 'Design', pct: 45 },
  { id: 'build', label: 'Build', pct: 60 },
  { id: 'verify', label: 'Verify', pct: 75 },
  { id: 'launch', label: 'Launch', pct: 90 },
  { id: 'grow', label: 'Grow', pct: 100 },
]);

/**
 * Default 14-agent cohort used when external state omits agent descriptors.
 * @type {ReadonlyArray<{name: string, role: string, stageId: string, model: string, orchestrator?: boolean}>}
 */
const DEFAULT_AGENTS = Object.freeze([
  { name: 'Orchestrator', role: 'Mission Coordinator', stageId: 'start', model: 'agy/gemini-4-hydrogen-medium', orchestrator: true },
  { name: 'Product Strategist', role: 'Scope & Outcomes', stageId: 'discover', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Research Analyst', role: 'Repo & Web Discovery', stageId: 'discover', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Reference Scout', role: 'Prior Art & Patterns', stageId: 'discover', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'System Architect', role: 'Hexagonal Boundaries', stageId: 'plan', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Execution Planner', role: 'Milestone Sequencing', stageId: 'plan', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Design Director', role: 'Obsidian Crimson UI', stageId: 'design', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Motion Engineer', role: '3D WebGL & GSAP', stageId: 'design', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Frontend Builder', role: 'HUD & Components', stageId: 'build', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Backend Builder', role: 'API & Sandboxing', stageId: 'build', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'QA Verifier', role: 'Browser & Unit Gates', stageId: 'verify', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Security Auditor', role: 'Trust & Secret Scan', stageId: 'verify', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'DevOps Release', role: 'Container & Runtime', stageId: 'launch', model: 'agy/gemini-4-hydrogen-medium' },
  { name: 'Growth Telemetry', role: 'Docs, SEO & Metrics', stageId: 'grow', model: 'agy/gemini-4-hydrogen-medium' },
]);

/**
 * Camera view presets for the 3D Spatial Brain Connectome HUD.
 * @type {Readonly<Record<string, {label: string, position: [number, number, number], target: [number, number, number]}>>}
 */
const CAMERA_PRESETS = Object.freeze({
  orbital: { label: 'Orbital', position: [7.6, 3.8, 13.4], target: [0, 0.25, 0] },
  cortex: { label: 'Cortex', position: [-11.4, 2.4, 7.6], target: [0, 0.25, 0] },
  thalamus: { label: 'Thalamus', position: [3.6, 1.8, 7.0], target: [0, 0.2, 0.1] },
  top: { label: 'Axial Top', position: [0, 14.6, 2.2], target: [0, 0.25, 0] },
});

/**
 * Builds a deterministic 8-stage / 14-agent default spatial topology.
 * Used as a fallback whenever `getState()` is omitted or returns partial state.
 *
 * @returns {{
 *   stages: Array<{id: string, label: string, pct: number}>,
 *   agents: Array<{name: string, role: string, stageId: string, model: string, orchestrator: boolean}>,
 *   connections: Array<{from: string, to: string, kind: ('spine'|'delegate')}>
 * }} Normalized default topology with stages, agents, and spine/delegation edges.
 */
export function createDefaultMeshTopology() {
  const stages = DEFAULT_STAGES.map((stage) => ({ ...stage }));
  const agents = DEFAULT_AGENTS.map((agent) => ({
    ...agent,
    orchestrator: Boolean(agent.orchestrator),
  }));
  const connections = [];

  for (let i = 0; i < stages.length - 1; i += 1) {
    connections.push({
      from: `stage:${stages[i].id}`,
      to: `stage:${stages[i + 1].id}`,
      kind: 'spine',
    });
  }
  for (const agent of agents) {
    connections.push({
      from: `stage:${agent.stageId}`,
      to: `agent:${agent.name}`,
      kind: 'delegate',
    });
  }

  return { stages, agents, connections };
}

/**
 * Infers a pipeline stage identifier from an agent descriptor when `stageId` is absent.
 *
 * @param {Object} agent - Raw agent descriptor object.
 * @param {number} index - Agent index in the cohort list.
 * @param {number} total - Total number of agents in the cohort.
 * @returns {string} Matched stage ID from `DEFAULT_STAGES`.
 */
function inferAgentStageId(agent, index, total) {
  if (agent?.stageId) return String(agent.stageId);
  if (agent?.stage) return String(agent.stage);
  if (agent?.orchestrator) return 'start';
  const haystack = `${agent?.name || ''} ${agent?.role || ''} ${agent?.description || ''}`.toLowerCase();
  if (/research|reference|product|discover/.test(haystack)) return 'discover';
  if (/architect|planner|plan\b/.test(haystack)) return 'plan';
  if (/design|brand|ux|motion/.test(haystack)) return 'design';
  if (/build|engineer|frontend|backend|develop/.test(haystack)) return 'build';
  if (/\bqa\b|test|review|security|audit|verify/.test(haystack)) return 'verify';
  if (/devops|production|deploy|release|ops\b|launch/.test(haystack)) return 'launch';
  if (/seo|market|content|growth|sales|support/.test(haystack)) return 'grow';
  const slot = 1 + Math.floor((index / Math.max(1, total)) * (DEFAULT_STAGES.length - 1));
  return DEFAULT_STAGES[Math.min(DEFAULT_STAGES.length - 1, Math.max(0, slot))].id;
}

/**
 * Normalizes arbitrary mesh state shapes (both `window.Journey.getState()` and
 * custom `{ stages, agents, connections, selectedAgent, runningAgent, doneAgents }`
 * contracts) into a canonical structure for `mountSpatialMesh3D`.
 *
 * @param {Object|null|undefined} rawState - Raw mesh state snapshot.
 * @returns {{
 *   stages: Array<{id: string, label: string, pct: number}>,
 *   agents: Array<Object>,
 *   connections: Array<{from: string, to: string, kind: string}>,
 *   selectedAgent: string|null,
 *   runningAgents: Set<string>,
 *   doneAgents: Set<string>,
 *   calls: Object<string, number>,
 *   steps: Object<string, Object>
 * }} Canonical spatial mesh state.
 */
export function normalizeMeshState(rawState) {
  const defaults = createDefaultMeshTopology();
  const src = rawState && typeof rawState === 'object' ? rawState : {};

  const stages = Array.isArray(src.stages) && src.stages.length > 0
    ? src.stages.map((stage, idx) => ({
        id: String(stage?.id || DEFAULT_STAGES[idx]?.id || `stage-${idx}`),
        label: String(stage?.label || stage?.id || `Stage ${idx + 1}`),
        pct: Number.isFinite(stage?.pct) ? stage.pct : Math.round((idx / Math.max(1, src.stages.length - 1)) * 100),
      }))
    : defaults.stages;

  const validStageIds = new Set(stages.map((s) => s.id));
  const rawAgents = Array.isArray(src.agents) && src.agents.length > 0 ? src.agents : defaults.agents;
  const agents = rawAgents.map((agent, idx) => {
    const candidateStage = inferAgentStageId(agent, idx, rawAgents.length);
    const stageId = validStageIds.has(candidateStage) ? candidateStage : stages[0].id;
    return {
      ...agent,
      name: String(agent?.name || `Agent ${idx + 1}`),
      role: String(agent?.role || agent?.title || (agent?.orchestrator ? 'Mission Coordinator' : 'Specialist')),
      model: String(agent?.model || agent?.preset || 'agy/gemini-4-hydrogen-medium'),
      stageId,
      orchestrator: Boolean(agent?.orchestrator),
    };
  });

  let connections;
  if (Array.isArray(src.connections) && src.connections.length > 0) {
    connections = src.connections
      .filter((conn) => conn && conn.from && conn.to)
      .map((conn) => ({
        from: String(conn.from),
        to: String(conn.to),
        kind: String(conn.kind || 'delegate'),
      }));
  } else {
    connections = [];
    for (let i = 0; i < stages.length - 1; i += 1) {
      connections.push({
        from: `stage:${stages[i].id}`,
        to: `stage:${stages[i + 1].id}`,
        kind: 'spine',
      });
    }
    for (const agent of agents) {
      connections.push({
        from: `stage:${agent.stageId}`,
        to: `agent:${agent.name}`,
        kind: 'delegate',
      });
    }
  }

  const runningAgents = new Set();
  if (Array.isArray(src.active)) {
    for (const name of src.active) if (name) runningAgents.add(String(name));
  }
  if (Array.isArray(src.runningAgent)) {
    for (const name of src.runningAgent) if (name) runningAgents.add(String(name));
  } else if (typeof src.runningAgent === 'string' && src.runningAgent) {
    runningAgents.add(src.runningAgent);
  }

  const doneAgents = new Set();
  if (Array.isArray(src.done)) {
    for (const name of src.done) if (name) doneAgents.add(String(name));
  }
  if (Array.isArray(src.doneAgents)) {
    for (const name of src.doneAgents) if (name) doneAgents.add(String(name));
  }

  const selectedAgent = src.selectedAgent ?? src.selected ?? null;

  return {
    stages,
    agents,
    connections,
    selectedAgent: selectedAgent ? String(selectedAgent) : null,
    runningAgents,
    doneAgents,
    calls: src.calls && typeof src.calls === 'object' ? { ...src.calls } : {},
    steps: src.steps && typeof src.steps === 'object' ? { ...src.steps } : {},
  };
}

/**
 * Draws a rounded rectangle path cleanly with fallback for environments missing `ctx.roundRect`.
 *
 * @param {CanvasRenderingContext2D} ctx - 2D canvas rendering context.
 * @param {number} x - Left coordinate.
 * @param {number} y - Top coordinate.
 * @param {number} width - Rectangle width.
 * @param {number} height - Rectangle height.
 * @param {number} radius - Corner radius in pixels.
 * @returns {void}
 */
function traceRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  const r = Math.min(radius, width / 2, height / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a crisp 2x Retina-DPI CanvasTexture HUD badge (`512x160`) for 3D stage pylons.
 * Renders a dark-glass obsidian pill with specular rim, crimson status pip, crisp white
 * title typography, and tabular monospace subtitle. Caller is responsible for disposing
 * the returned texture via `disposeObjectTree`.
 *
 * @param {string} title - Primary label text (e.g. `"01  START"`).
 * @param {string} [subtitle=''] - Secondary muted caption text (e.g. `"0% · 1 NODE"`).
 * @param {string} [accentHex='#ff2a2a'] - Crimson accent border and status pip color.
 * @returns {THREE.CanvasTexture|null} Generated texture, or `null` if 2D canvas is unavailable.
 */
export function createStageLabelTexture(title, subtitle = '', accentHex = '#ff2a2a') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pad = 10;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  // Soft outer aura
  ctx.save();
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(7, 7, 11, 0.92)';
  traceRoundedRect(ctx, pad, pad, w, h, 20);
  ctx.fill();
  ctx.restore();

  // Dark-glass obsidian fill gradient
  const grad = ctx.createLinearGradient(0, pad, 0, pad + h);
  grad.addColorStop(0, 'rgba(20, 20, 28, 0.94)');
  grad.addColorStop(1, 'rgba(6, 6, 10, 0.96)');
  ctx.fillStyle = grad;
  traceRoundedRect(ctx, pad, pad, w, h, 20);
  ctx.fill();

  // Outer crimson accent border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  traceRoundedRect(ctx, pad, pad, w, h, 20);
  ctx.stroke();

  // Subtle top specular highlight edge
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  traceRoundedRect(ctx, pad + 3, pad + 3, w - 6, h - 6, 17);
  ctx.stroke();

  // Left crimson telemetry status pip
  const pipX = pad + 34;
  const pipY = subtitle ? pad + 50 : pad + h / 2;
  ctx.save();
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 14;
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(pipX, pipY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#fff5f5';
  ctx.beginPath();
  ctx.arc(pipX, pipY, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Primary stage title
  ctx.fillStyle = '#f8f5f6';
  ctx.font = '700 38px "Archivo", "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const safeTitle = String(title || '').slice(0, 22);
  ctx.fillText(safeTitle, pad + 60, subtitle ? pad + 51 : pad + h / 2);

  if (subtitle) {
    ctx.fillStyle = '#b9b4be';
    ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(String(subtitle).slice(0, 30), pad + 60, pad + 102);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Formats an agent name into a crisp compact label for `384x112` 3D satellite sprites.
 *
 * @param {string} name - Full agent name.
 * @returns {string} Compact label up to 18 characters.
 */
function formatAgentShortName(name) {
  const clean = String(name || 'Agent').trim();
  if (clean.length <= 18) return clean;
  return `${clean.slice(0, 17)}…`;
}

/**
 * Generates a crisp `384x112` 2x Retina-DPI CanvasTexture badge for specialist agent satellites.
 * Visual border, status pip, and glow adapt to `stateKey` (`idle`, `active`, `done`, `selected`).
 *
 * @param {string} name - Agent display name.
 * @param {('idle'|'active'|'done'|'selected')} [stateKey='idle'] - Current visual status state.
 * @returns {THREE.CanvasTexture|null} Generated sprite texture, or `null` if 2D canvas is unavailable.
 */
function createAgentBadgeTexture(name, stateKey = 'idle') {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const paletteMap = {
    idle: {
      border: 'rgba(255, 42, 42, 0.44)',
      glow: 'rgba(255, 42, 42, 0.25)',
      pip: '#8f1d24',
      text: '#e4e0e6',
      lineWidth: 2.5,
      blur: 6,
    },
    active: {
      border: '#ff2a2a',
      glow: '#ff2a2a',
      pip: '#ff3b3b',
      text: '#ffffff',
      lineWidth: 4.5,
      blur: 18,
    },
    done: {
      border: '#ff9696',
      glow: 'rgba(255, 138, 138, 0.55)',
      pip: '#ffc4c4',
      text: '#f9f4f5',
      lineWidth: 3.2,
      blur: 10,
    },
    selected: {
      border: '#ffffff',
      glow: '#ff2a2a',
      pip: '#ffffff',
      text: '#ffffff',
      lineWidth: 4.5,
      blur: 20,
    },
  };
  const style = paletteMap[stateKey] || paletteMap.idle;

  const pad = 10;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.save();
  ctx.shadowColor = style.glow;
  ctx.shadowBlur = style.blur;
  ctx.fillStyle = 'rgba(8, 8, 13, 0.92)';
  traceRoundedRect(ctx, pad, pad, w, h, 16);
  ctx.fill();
  ctx.restore();

  const bgGrad = ctx.createLinearGradient(0, pad, 0, pad + h);
  bgGrad.addColorStop(0, 'rgba(24, 24, 33, 0.94)');
  bgGrad.addColorStop(1, 'rgba(8, 8, 13, 0.96)');
  ctx.fillStyle = bgGrad;
  traceRoundedRect(ctx, pad, pad, w, h, 16);
  ctx.fill();

  ctx.strokeStyle = style.border;
  ctx.lineWidth = style.lineWidth;
  traceRoundedRect(ctx, pad, pad, w, h, 16);
  ctx.stroke();

  if (stateKey === 'selected') {
    ctx.strokeStyle = 'rgba(255, 42, 42, 0.72)';
    ctx.lineWidth = 2;
    traceRoundedRect(ctx, pad + 4, pad + 4, w - 8, h - 8, 12);
    ctx.stroke();
  }

  // Status pip
  const pipX = pad + 26;
  const pipY = pad + h / 2;
  ctx.save();
  ctx.shadowColor = style.glow;
  ctx.shadowBlur = stateKey === 'active' || stateKey === 'selected' ? 12 : 4;
  ctx.fillStyle = style.pip;
  ctx.beginPath();
  ctx.arc(pipX, pipY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Agent short name
  ctx.fillStyle = style.text;
  ctx.font = '700 25px "Archivo", "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(formatAgentShortName(name), pad + 46, pipY + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a smooth procedural radial gradient CanvasTexture for base floor glow halos.
 *
 * @param {string} innerColor - Center RGBA color stop.
 * @param {string} midColor - Mid-falloff RGBA color stop.
 * @param {number} [size=256] - Square texture dimension in pixels.
 * @returns {THREE.CanvasTexture|null} Generated radial glow texture or `null`.
 */
function createRadialGlowTexture(innerColor, midColor, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.38, midColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a lightweight procedural dark-studio PMREM environment map so `MeshPhysicalMaterial`
 * obsidian surfaces reflect crisp specular rim highlights without external HDR network requests.
 *
 * @param {THREE.WebGLRenderer} renderer - Active WebGLRenderer instance.
 * @returns {THREE.WebGLRenderTarget|null} Generated PMREM render target, or `null` on fallback.
 */
function createDarkStudioEnvMap(renderer) {
  if (!renderer || typeof THREE.PMREMGenerator !== 'function') return null;
  let pmrem = null;
  const envScene = new THREE.Scene();
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    envScene.background = new THREE.Color(0x060609);

    const topStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 5),
      new THREE.MeshBasicMaterial({ color: 0xf6f4f8, side: THREE.DoubleSide })
    );
    topStrip.position.set(0, 10, 2);
    topStrip.rotation.x = Math.PI / 2;

    const coolSide = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 8),
      new THREE.MeshBasicMaterial({ color: 0x8ea0bd, side: THREE.DoubleSide })
    );
    coolSide.position.set(-10, 3, -6);
    coolSide.lookAt(0, 0, 0);

    const crimsonPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshBasicMaterial({ color: 0xff2a2a, side: THREE.DoubleSide })
    );
    crimsonPanel.position.set(10, 1.5, 4);
    crimsonPanel.lookAt(0, 0, 0);

    envScene.add(topStrip, coolSide, crimsonPanel);
    const rt = pmrem.fromScene(envScene, 0.04);
    return rt;
  } catch (_err) {
    return null;
  } finally {
    disposeObjectTree(envScene);
    if (pmrem && typeof pmrem.dispose === 'function') pmrem.dispose();
  }
}

/**
 * Disposes every BufferGeometry, Material, and Texture inside a Three.js Object3D subtree.
 * Safe to call repeatedly or on partially initialized groups.
 *
 * @param {THREE.Object3D|null|undefined} root - Root Object3D whose GPU resources should be freed.
 * @returns {void}
 */
export function disposeObjectTree(root) {
  if (!root || typeof root.traverse !== 'function') return;
  const textureKeys = ['map', 'emissiveMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'envMap'];

  const disposeMaterial = (material) => {
    if (!material) return;
    for (const key of textureKeys) {
      if (material[key] && typeof material[key].dispose === 'function') {
        material[key].dispose();
      }
    }
    if (typeof material.dispose === 'function') {
      material.dispose();
    }
  };

  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (Array.isArray(obj.material)) {
      for (const mat of obj.material) disposeMaterial(mat);
    } else if (obj.material) {
      disposeMaterial(obj.material);
    }
  });
}

/**
 * Creates a procedural GLSL Fresnel pulse ShaderMaterial for the Home 3D inner nucleus
 * and central reactor core. Renders an obsidian crimson energy core whose rim and
 * harmonic plasma scan bands pulse smoothly over `uTime`.
 *
 * @returns {THREE.ShaderMaterial} Configured Fresnel crimson pulse shader material.
 */
export function createFresnelNucleusMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 1.0 },
      uCoreColor: { value: new THREE.Color(0x160306) },
      uRimColor: { value: new THREE.Color(0xff2a2a) },
      uHotColor: { value: new THREE.Color(0xff7a7a) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      uniform float uTime;

      void main() {
        vLocalPos = position;
        float breathe = 1.0 + 0.032 * sin(uTime * 2.2 + position.y * 3.1 + position.x * 2.3);
        vec3 displaced = position * breathe;
        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform float uPulse;
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform vec3 uHotColor;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float ndotv = clamp(abs(dot(normalize(vNormalView), viewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.25);
        float scanWave = 0.5 + 0.5 * sin(vLocalPos.y * 8.5 - uTime * 2.7);
        float lattice = 0.5 + 0.5 * cos(vLocalPos.x * 9.0 + vLocalPos.z * 9.0 + uTime * 1.4);
        float pulse = (0.76 + 0.24 * sin(uTime * 1.9)) * uPulse;
        vec3 color = mix(uCoreColor, uRimColor, fresnel * (0.85 + 0.35 * scanWave));
        color += uHotColor * pow(fresnel, 3.2) * (0.55 + 0.35 * scanWave + 0.15 * lattice) * pulse;
        float alpha = clamp(0.36 + fresnel * 0.64, 0.32, 0.96);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Creates a GLSL liquid-obsidian floor ShaderMaterial with expanding crimson wave
 * caustics, concentric holographic radar rings, and smooth void edge attenuation.
 *
 * @returns {THREE.ShaderMaterial} Configured liquid obsidian ripple floor material.
 */
export function createLiquidRippleFloorMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulsePos: { value: new THREE.Vector2(0, 0) },
      uPulseBoost: { value: 0.45 },
      uObsidian: { value: new THREE.Color(0x050508) },
      uCrimson: { value: new THREE.Color(0xe60000) },
      uHot: { value: new THREE.Color(0xff4d4d) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vWorldXZ;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldXZ = worldPos.xz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vWorldXZ;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uPulsePos;
      uniform float uPulseBoost;
      uniform vec3 uObsidian;
      uniform vec3 uCrimson;
      uniform vec3 uHot;

      void main() {
        float dist = length(vWorldXZ);
        float radialFade = 1.0 - smoothstep(4.5, 15.0, dist);
        if (radialFade <= 0.002) discard;

        float waveA = sin(dist * 2.15 - uTime * 2.6);
        float waveB = cos(dist * 4.2 + uTime * 1.4 + sin(vWorldXZ.x * 0.7) * 0.9);
        float caustic = pow(clamp(0.5 + 0.5 * waveA * waveB, 0.0, 1.0), 3.4);

        float radarRing = smoothstep(0.06, 0.0, abs(fract(dist * 0.48 - uTime * 0.14) - 0.5));
        float focusDist = length(vWorldXZ - uPulsePos);
        float focusRipple = smoothstep(2.4, 0.0, focusDist) * (0.5 + 0.5 * sin(focusDist * 6.0 - uTime * 5.0));

        vec3 col = uObsidian;
        col += uCrimson * (caustic * 0.36 + radarRing * 0.24) * radialFade;
        col += uHot * (focusRipple * uPulseBoost + pow(caustic, 2.0) * 0.18) * radialFade;
        float alpha = clamp((0.18 + caustic * 0.34 + radarRing * 0.22 + focusRipple * 0.35) * radialFade, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Safely creates a WebGLRenderer inside a target canvas with ACESFilmic tone mapping
 * and clamped DPR. Returns `null` if WebGL is unsupported or blocked.
 *
 * @param {HTMLCanvasElement} canvas - Target canvas element.
 * @param {{alpha?: boolean, maxDpr?: number, exposure?: number}} [opts] - Renderer options.
 * @returns {THREE.WebGLRenderer|null} Initialized WebGLRenderer or `null` on failure.
 */
function createSafeRenderer(canvas, opts = {}) {
  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: opts.alpha !== false,
      powerPreference: 'high-performance',
    });
    const maxDpr = Number.isFinite(opts.maxDpr) ? opts.maxDpr : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = Number.isFinite(opts.exposure) ? opts.exposure : 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return renderer;
  } catch (_err) {
    return null;
  }
}

/**
 * Computes clamped container dimensions `(width, height)` with safe non-zero fallbacks.
 *
 * @param {HTMLElement} container - Host element.
 * @returns {{width: number, height: number}} Pixel dimensions at least 1x1.
 */
function getContainerSize(container) {
  const rect = container.getBoundingClientRect();
  return {
    width: Math.max(1, Math.round(rect.width || container.clientWidth || 320)),
    height: Math.max(1, Math.round(rect.height || container.clientHeight || 220)),
  };
}

/**
 * Escapes HTML special characters for safe tooltip and HUD text rendering.
 *
 * @param {unknown} value - Raw text value.
 * @returns {string} HTML-escaped string.
 */
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

/**
 * Mounts the K.R.Y.Z.E.N Home 3D Brain Connectome scene inside `container`.
 * Uses an asymmetric full-bleed stage composition (`x: +1.55` on wide aspect `> 1.3`,
 * `x: 0` on narrow mobile) with the sculpted Obsidian & Crimson 3D Brain (`scale: 1.05`),
 * radial crimson floor halo + concentric synaptic horizon rings beneath the brainstem
 * (`y = -1.85`), 14 orbiting Neuron Soma micro-nodes tethered around the cortical envelope,
 * and instanced ember sparks.
 *
 * Automatically pauses `requestAnimationFrame` when:
 *   - `container` is scrolled out of view (`IntersectionObserver`)
 *   - Home view is inactive (`#homeView` exists and `!document.body.classList.contains('home-mode')`)
 *   - `container.offsetParent === null`
 *   - `document.hidden` is true (`visibilitychange`)
 *   - `prefers-reduced-motion: reduce` is enabled (renders one crisp static frame)
 *
 * @param {HTMLElement} container - Host container element (typically `#homeHero3dStage`).
 * @returns {{
 *   resize: () => void,
 *   setPaused: (paused: boolean) => void,
 *   renderOnce: () => void,
 *   dispose: () => void
 * }} Lifecycle controller for resizing, pausing, single-frame rendering, and full VRAM disposal.
 * @throws {TypeError} If `container` is not a valid `HTMLElement`.
 */
export function mountHomeHero3D(container) {
  if (!(container instanceof HTMLElement)) {
    throw new TypeError('mountHomeHero3D(container) requires an HTMLElement container.');
  }

  let canvas = container.querySelector('#homeHeroCanvas');
  let createdCanvas = false;
  if (!(canvas instanceof HTMLCanvasElement)) {
    canvas = document.createElement('canvas');
    canvas.id = 'homeHeroCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);
    createdCanvas = true;
  }

  const renderer = createSafeRenderer(canvas, { alpha: true, maxDpr: 1.5, exposure: 1.2 });
  if (!renderer) {
    container.classList.add('is-fallback');
    container.classList.remove('is-ready');
    return {
      resize() {},
      setPaused() {},
      renderOnce() {},
      dispose() {
        if (createdCanvas && canvas.parentNode === container) {
          canvas.remove();
        }
      },
    };
  }

  container.classList.remove('is-fallback');
  container.classList.add('is-ready');

  const scene = new THREE.Scene();
  const envTarget = createDarkStudioEnvMap(renderer);
  if (envTarget) scene.environment = envTarget.texture;

  const { width: initW, height: initH } = getContainerSize(container);
  const initAspect = initW / initH;
  const camera = new THREE.PerspectiveCamera(42, initAspect, 0.1, 60);
  camera.position.set(0, 0.35, initAspect > 1.3 ? 6.4 : 7.0);
  renderer.setSize(initW, initH, false);

  // Multi-point specular lighting: crisp warm key + crimson sub-surface + cool slate rim
  const ambientLight = new THREE.AmbientLight(0x1b151a, 1.05);
  const keyLight = new THREE.DirectionalLight(0xfff5f5, 2.2);
  keyLight.position.set(4.8, 6.2, 4.6);
  const crimsonLight = new THREE.PointLight(0xff2a2a, 5.2, 20, 1.0);
  crimsonLight.position.set(0.8, -0.9, 2.6);
  const slateRimLight = new THREE.DirectionalLight(0x9aa4b8, 1.25);
  slateRimLight.position.set(-4.5, 2.8, -4.8);
  scene.add(ambientLight, keyLight, crimsonLight, slateRimLight);

  const stageGroup = new THREE.Group();
  const assemblyGroup = new THREE.Group();
  stageGroup.add(assemblyGroup);
  scene.add(stageGroup);

  const computeStageOffsetX = (aspect) => (aspect > 1.3 ? 1.55 : 0);
  let targetOffsetX = computeStageOffsetX(initAspect);
  stageGroup.position.x = targetOffsetX;

  // 1. Anatomical 3D Brain Connectome assembly (hemispheres, cerebellum, brainstem, axons, synapses)
  const brainAssembly = createBrainCoreAssembly({
    scale: 1.05,
    segW: 44,
    segH: 32,
    synapseCount: 340,
    opacity: 0.62,
    axonalOpacity: 0.68,
    pixelRatio: renderer.getPixelRatio(),
  });
  assemblyGroup.add(brainAssembly.group);

  // 2. Subtle radial crimson floor halo + concentric synaptic horizon rings beneath the brainstem
  const haloFloorGroup = new THREE.Group();
  haloFloorGroup.position.set(0, -1.85, 0);
  const glowTex = createRadialGlowTexture('rgba(255, 42, 42, 0.42)', 'rgba(180, 12, 22, 0.14)', 256);
  if (glowTex) {
    const glowPlaneGeom = new THREE.PlaneGeometry(5.8, 5.8);
    glowPlaneGeom.rotateX(-Math.PI / 2);
    const glowPlaneMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    haloFloorGroup.add(new THREE.Mesh(glowPlaneGeom, glowPlaneMat));
  }
  const floorRingInnerGeom = new THREE.RingGeometry(1.38, 1.402, 72);
  floorRingInnerGeom.rotateX(-Math.PI / 2);
  const floorRingInnerMat = new THREE.MeshBasicMaterial({
    color: 0xff2a2a,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
  });
  const floorRingMidGeom = new THREE.RingGeometry(2.04, 2.058, 96);
  floorRingMidGeom.rotateX(-Math.PI / 2);
  const floorRingMidMat = new THREE.MeshBasicMaterial({
    color: 0x9aa4b8,
    transparent: true,
    opacity: 0.17,
    side: THREE.DoubleSide,
  });
  const floorRingOuterGeom = new THREE.RingGeometry(2.68, 2.695, 112);
  floorRingOuterGeom.rotateX(-Math.PI / 2);
  const floorRingOuterMat = new THREE.MeshBasicMaterial({
    color: 0x6b141c,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
  });
  haloFloorGroup.add(
    new THREE.Mesh(floorRingInnerGeom, floorRingInnerMat),
    new THREE.Mesh(floorRingMidGeom, floorRingMidMat),
    new THREE.Mesh(floorRingOuterGeom, floorRingOuterMat)
  );
  stageGroup.add(haloFloorGroup);

  // 3. 14 orbiting Neuron Soma micro-nodes tethered around the brain's cortical envelope
  const SOMA_COUNT = 14;
  const somaOrbitGroup = new THREE.Group();
  assemblyGroup.add(somaOrbitGroup);

  const somaNodes = [];
  const somaGeom = new THREE.IcosahedronGeometry(0.072, 2);
  const somaHaloGeom = new THREE.RingGeometry(0.105, 0.125, 32);
  const somaHaloMat = createSynapticHaloRingMaterial({
    color: 0xe60000,
    hotColor: 0xff7070,
    activity: 0.58,
    opacity: 0.56,
    seed: 0.25,
  });

  // Pre-allocated single-draw-call axon tether lines connecting each soma to its cortical anchor + neighbor
  const tetherPositions = new Float32Array(SOMA_COUNT * 2 * 2 * 3);
  const tetherGeom = new THREE.BufferGeometry();
  const tetherPosAttr = new THREE.BufferAttribute(tetherPositions, 3);
  tetherPosAttr.setUsage(THREE.DynamicDrawUsage);
  tetherGeom.setAttribute('position', tetherPosAttr);
  const tetherMat = new THREE.LineBasicMaterial({
    color: 0xff2a2a,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const tetherLines = new THREE.LineSegments(tetherGeom, tetherMat);
  somaOrbitGroup.add(tetherLines);

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < SOMA_COUNT; i += 1) {
    const isCrimson = i % 2 === 0;
    const baseActivity = isCrimson ? 0.85 : 0.42;
    const somaMat = createNeuronSomaMaterial({
      color: isCrimson ? 0xe60000 : 0x991b1b,
      obsidianColor: 0x09090e,
      hotColor: isCrimson ? 0xff4d4d : 0xdc2626,
      activity: baseActivity,
      selected: 0.0,
      opacity: 0.94,
      seed: i / SOMA_COUNT,
    });
    const mesh = new THREE.Mesh(somaGeom, somaMat);
    const halo = new THREE.Mesh(somaHaloGeom, somaHaloMat);
    halo.rotation.x = Math.PI * 0.35;
    mesh.add(halo);
    somaOrbitGroup.add(mesh);

    // Fibonacci cortical envelope anchor point at unit brain scale
    const ny = 1 - (i / Math.max(1, SOMA_COUNT - 1)) * 1.65 - 0.1;
    const radialSin = Math.sqrt(Math.max(0.08, 1 - ny * ny));
    const phi = i * goldenAngle;
    const anchorX = Math.cos(phi) * radialSin * 1.34;
    const anchorY = ny * 1.05;
    const anchorZ = Math.sin(phi) * radialSin * 1.68;

    const orbitRadiusX = 1.92 + (i % 3) * 0.2;
    const orbitRadiusZ = 2.28 + (i % 3) * 0.22;
    const speed = (i % 2 === 0 ? 0.34 : -0.26) * (0.85 + (i % 4) * 0.08);
    const phase = (i / SOMA_COUNT) * Math.PI * 2;
    const tiltY = (ny * 0.95) + ((i % 2 === 0 ? 1 : -1) * 0.24);
    const bobAmp = 0.18 + (i % 3) * 0.06;

    somaNodes.push({
      mesh,
      mat: somaMat,
      baseActivity,
      orbitRadiusX,
      orbitRadiusZ,
      speed,
      phase,
      tiltY,
      bobAmp,
      anchorX,
      anchorY,
      anchorZ,
    });
  }

  // 4. Instanced subtle ember sparks
  const EMBER_COUNT = 96;
  const emberGeom = new THREE.OctahedronGeometry(0.026, 0);
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xff4040,
    transparent: true,
    opacity: 0.7,
  });
  const emberMesh = new THREE.InstancedMesh(emberGeom, emberMat, EMBER_COUNT);
  emberMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const emberSeeds = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < EMBER_COUNT; i += 1) {
    const theta = (i / EMBER_COUNT) * Math.PI * 2 + (i % 5) * 0.31;
    const radius = 1.85 + ((i * 37) % 100) / 100 * 1.95;
    const yBase = (((i * 53) % 100) / 100 - 0.5) * 2.6;
    const speed = 0.15 + ((i * 19) % 100) / 100 * 0.3;
    const scale = 0.5 + ((i * 29) % 100) / 100 * 0.85;
    emberSeeds.push({ theta, radius, yBase, speed, scale });
  }
  assemblyGroup.add(emberMesh);

  // Lifecycle & interaction state
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timer = new THREE.Timer();
  timer.connect(document);
  const pointerTarget = { x: 0, y: 0 };
  const pointerCurrent = { x: 0, y: 0 };
  let elapsed = 0;
  let rafId = 0;
  let disposed = false;
  let manualPaused = false;
  let isIntersecting = true;
  let contextLost = false;

  /**
   * Evaluates whether the Home 3D loop should stay paused.
   * @returns {boolean} True when hidden, offscreen, inactive view, context-lost, or reduced-motion.
   */
  function shouldPauseLoop() {
    if (disposed || manualPaused || contextLost || document.hidden || !isIntersecting) return true;
    if (reducedMotionMq.matches) return true;
    const hasHomeView = Boolean(document.getElementById('homeView'));
    if (hasHomeView && !document.body.classList.contains('home-mode')) return true;
    if (container.offsetParent === null) return true;
    return false;
  }

  /**
   * Advances simulation transforms and procedural brain shaders by `dt` seconds
   * and renders a single frame with zero per-frame object allocations.
   * @param {number} dt - Clamped frame delta in seconds.
   * @returns {void}
   */
  function stepAndRender(dt) {
    elapsed += dt;

    const metabolicEnergy = 0.78 + 0.14 * Math.sin(elapsed * 1.4);
    brainAssembly.update(elapsed, null, null, metabolicEnergy);

    const brainBobY = Math.sin(elapsed * 0.7) * 0.04;
    const brainRotY = elapsed * 0.18;
    brainAssembly.group.position.y = brainBobY;
    brainAssembly.group.rotation.y = brainRotY;

    const cosB = Math.cos(brainRotY);
    const sinB = Math.sin(brainRotY);

    somaHaloMat.uniforms.uTime.value = elapsed;
    somaHaloMat.uniforms.uActivity.value = 0.55 + 0.18 * Math.sin(elapsed * 1.8);

    for (let i = 0; i < somaNodes.length; i += 1) {
      const n = somaNodes[i];
      const angle = n.phase + elapsed * n.speed;
      const sx = Math.cos(angle) * n.orbitRadiusX;
      const sy = n.tiltY + Math.sin(angle * 2.0 + n.phase) * n.bobAmp;
      const sz = Math.sin(angle) * n.orbitRadiusZ;
      n.mesh.position.set(sx, sy, sz);
      n.mesh.rotation.y = angle * 1.4;
      n.mat.uniforms.uTime.value = elapsed;
      n.mat.uniforms.uActivity.value = n.baseActivity + 0.22 * Math.sin(elapsed * 2.0 + n.phase);
    }

    // Update cortical tether + neighbor ring segments in-place (zero allocations)
    for (let i = 0; i < somaNodes.length; i += 1) {
      const n = somaNodes[i];
      const nextN = somaNodes[(i + 1) % somaNodes.length];
      const ax = n.anchorX * cosB + n.anchorZ * sinB;
      const ay = n.anchorY + brainBobY;
      const az = -n.anchorX * sinB + n.anchorZ * cosB;

      const baseIdx = i * 12;
      // Cortical anchor -> soma
      tetherPositions[baseIdx] = ax;
      tetherPositions[baseIdx + 1] = ay;
      tetherPositions[baseIdx + 2] = az;
      tetherPositions[baseIdx + 3] = n.mesh.position.x;
      tetherPositions[baseIdx + 4] = n.mesh.position.y;
      tetherPositions[baseIdx + 5] = n.mesh.position.z;
      // Soma -> next soma
      tetherPositions[baseIdx + 6] = n.mesh.position.x;
      tetherPositions[baseIdx + 7] = n.mesh.position.y;
      tetherPositions[baseIdx + 8] = n.mesh.position.z;
      tetherPositions[baseIdx + 9] = nextN.mesh.position.x;
      tetherPositions[baseIdx + 10] = nextN.mesh.position.y;
      tetherPositions[baseIdx + 11] = nextN.mesh.position.z;
    }
    tetherPosAttr.needsUpdate = true;

    for (let i = 0; i < EMBER_COUNT; i += 1) {
      const s = emberSeeds[i];
      const angle = s.theta + elapsed * s.speed;
      const y = s.yBase + Math.sin(elapsed * 0.8 + s.theta) * 0.24;
      dummy.position.set(Math.cos(angle) * s.radius, y, Math.sin(angle) * s.radius);
      dummy.rotation.set(elapsed * 0.6 + i, elapsed * 0.4, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      emberMesh.setMatrixAt(i, dummy.matrix);
    }
    emberMesh.instanceMatrix.needsUpdate = true;

    const dampStep = Math.max(dt, 0.016);
    if (dt > 0) {
      pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 5.5, dampStep);
      pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 5.5, dampStep);
      stageGroup.position.x = THREE.MathUtils.damp(stageGroup.position.x, targetOffsetX, 7.0, dampStep);
    } else {
      stageGroup.position.x = targetOffsetX;
    }
    assemblyGroup.rotation.y = pointerCurrent.x * 0.36;
    assemblyGroup.rotation.x = pointerCurrent.y * 0.22;

    renderer.render(scene, camera);
  }

  /**
   * Main RAF tick callback. Stops automatically if pause predicates trigger.
   * @returns {void}
   */
  function tick() {
    rafId = 0;
    if (shouldPauseLoop()) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 1 / 30);
    stepAndRender(dt);
    rafId = requestAnimationFrame(tick);
  }

  /**
   * Starts or halts the RAF loop according to current visibility and motion preferences.
   * @returns {void}
   */
  function syncPlayback() {
    if (shouldPauseLoop()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      return;
    }
    if (!rafId) {
      timer.update();
      rafId = requestAnimationFrame(tick);
    }
  }

  /**
   * Recomputes renderer viewport, asymmetric horizontal offset, and camera projection
   * from container dimensions.
   * @returns {void}
   */
  function resize() {
    if (disposed || contextLost) return;
    const { width, height } = getContainerSize(container);
    const aspect = width / height;
    targetOffsetX = computeStageOffsetX(aspect);
    camera.aspect = aspect;
    camera.position.y = 0.35;
    camera.position.z = aspect > 1.3 ? 6.4 : 7.0;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    if (reducedMotionMq.matches || !rafId) {
      stepAndRender(0);
    }
  }

  /**
   * Explicitly pauses or resumes the animation loop.
   * @param {boolean} paused - True to pause, false to resume if visible.
   * @returns {void}
   */
  function setPaused(paused) {
    manualPaused = Boolean(paused);
    syncPlayback();
  }

  /**
   * Renders a single deterministic frame on demand.
   * @returns {void}
   */
  function renderOnce() {
    if (disposed || contextLost) return;
    stepAndRender(0);
  }

  const onPointerMove = (event) => {
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
    pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
  };

  const onPointerLeave = () => {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
  };

  const onVisibilityChange = () => syncPlayback();
  const onReducedMotionChange = () => {
    syncPlayback();
    if (reducedMotionMq.matches) renderOnce();
  };

  const onContextLost = (event) => {
    event.preventDefault();
    contextLost = true;
    container.classList.add('is-fallback');
    container.classList.remove('is-ready');
    syncPlayback();
  };

  const onContextRestored = () => {
    contextLost = false;
    container.classList.remove('is-fallback');
    container.classList.add('is-ready');
    resize();
    renderOnce();
    syncPlayback();
  };

  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerleave', onPointerLeave, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionMq.addEventListener('change', onReducedMotionChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isIntersecting = entry ? entry.isIntersecting : true;
      syncPlayback();
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(container);

  const bodyObserver = new MutationObserver(() => syncPlayback());
  bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // Initial crisp frame (guaranteed even under prefers-reduced-motion: reduce)
  stepAndRender(0);
  syncPlayback();

  /**
   * Releases every WebGL resource, DOM listener, observer, and RAF handle.
   * @returns {void}
   */
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    reducedMotionMq.removeEventListener('change', onReducedMotionChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    bodyObserver.disconnect();

    brainAssembly.dispose();
    disposeObjectTree(scene);
    if (envTarget && typeof envTarget.dispose === 'function') envTarget.dispose();
    renderer.dispose();
    if (createdCanvas && canvas.parentNode === container) {
      canvas.remove();
    }
  }

  return {
    resize,
    setPaused,
    renderOnce,
    dispose,
  };
}

/**
 * Injects scoped Obsidian & Crimson CSS rules for `.mesh3d-hud` inside `container`
 * if not already present, ensuring full self-containment inside `mesh3d.js`.
 *
 * @param {HTMLElement} container - Spatial mesh host container.
 * @returns {HTMLStyleElement|null} Created style element if injected, or `null` if reused.
 */
function ensureSpatialHudStyles(container) {
  if (container.querySelector('style[data-mesh3d-hud-style]')) return null;
  const styleEl = document.createElement('style');
  styleEl.dataset.mesh3dHudStyle = 'true';
  styleEl.textContent = `
    .mesh3d-hud {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 14px;
      z-index: 22;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
      padding: 8px 12px;
      border-radius: 8px;
      background: rgba(8, 8, 12, 0.84);
      border: 1px solid rgba(255, 42, 42, 0.28);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      pointer-events: auto;
      user-select: none;
    }
    .mesh3d-hud-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .mesh3d-hud-btn {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(18, 18, 24, 0.86);
      color: #c8c3cc;
      font: 600 10.5px/1 "JetBrains Mono", ui-monospace, monospace;
      letter-spacing: 0.04em;
      padding: 6px 9px;
      border-radius: 5px;
      cursor: pointer;
      transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease, transform 0.1s ease;
      white-space: nowrap;
    }
    .mesh3d-hud-btn:hover {
      border-color: rgba(255, 42, 42, 0.55);
      color: #ffffff;
      background: rgba(34, 14, 18, 0.9);
    }
    .mesh3d-hud-btn:active {
      transform: scale(0.97);
    }
    .mesh3d-hud-btn.is-active,
    .mesh3d-hud-btn[aria-pressed="true"] {
      border-color: #ff2a2a;
      background: rgba(230, 0, 0, 0.22);
      color: #ffffff;
      box-shadow: 0 0 12px rgba(255, 42, 42, 0.25);
    }
    .mesh3d-hud-telemetry {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font: 600 10.5px/1 "JetBrains Mono", ui-monospace, monospace;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #b7b1bc;
      padding: 4px 6px;
      white-space: nowrap;
    }
    .mesh3d-hud-telemetry::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ff2a2a;
      box-shadow: 0 0 8px #ff2a2a;
      flex: none;
    }
    @media (max-width: 760px) {
      .mesh3d-hud {
        left: 8px;
        right: 8px;
        bottom: 8px;
        padding: 7px 9px;
      }
      .mesh3d-hud-stages {
        display: none;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .mesh3d-hud-btn {
        transition: none !important;
      }
      .mesh3d-hud-btn:active {
        transform: none !important;
      }
    }
  `;
  container.appendChild(styleEl);
  return styleEl;
}

/**
 * Mounts the interactive 3D Spatial Brain Connectome inside `container` (typically `#mesh3dHost`).
 * Renders the sculpted Obsidian & Crimson 3D Brain Connectome & Cortical Constellation:
 *   - Multi-point specular lighting + `MeshPhysicalMaterial` obsidian bevels
 *   - Central translucent 3D Brain (`createBrainCoreAssembly` at `scale: 2.6`, `center: (0, 0.25, 0)`)
 *     revealing internal white-matter axonal pathways and glowing thalamus nucleus
 *   - Liquid Obsidian Ripple GLSL telemetry dais (`radarFloorY = -3.35`) with concentric
 *     telemetry rings and radial azimuth ticks below the brainstem
 *   - 8 anatomical cortical stage hubs positioned via `computeBrainStagePositions` with
 *     2x Retina-DPI HUD badges and pulsing cortical receptor rings
 *   - 14 interactive specialist Neuron Somas positioned via `computeBrainAgentPosition` with
 *     tilted dendritic receptor halos and crisp `384x112` state-aware sprite badges
 *   - Curved CatmullRom axonal spine, thalamocortical, and dendritic conduits with
 *     streaming action-potential packets and cortical shockwave propagation
 *   - Interactive `.mesh3d-hud` controls for camera presets, stage jump chips, and telemetry
 *   - Smooth `THREE.MathUtils.damp` camera glide cancelled cleanly on user pointer drag
 *
 * Automatically listens to `window` events `kryzen:mesh-state`, `kryzen:mesh-select`,
 * `kryzen:mesh-step`, and `kryzen:event`.
 *
 * @param {HTMLElement} container - Host container element (`#mesh3dHost`).
 * @param {() => Object} [getState] - Optional state provider returning `{ stages, agents, connections, selectedAgent, runningAgent, doneAgents }` or `Journey.getState()`.
 * @param {(agentName: string, agentObj: Object) => void} [onSelect] - Optional callback invoked on clean node click.
 * @returns {{
 *   syncState: (state?: Object) => void,
 *   focusAgent: (name: string) => void,
 *   focusStage: (stageName: string) => void,
 *   setCameraPreset: (preset: string) => void,
 *   fitCamera: () => void,
 *   setLayerVisibility: (nextLayers?: {tools?: boolean, skills?: boolean, flow?: boolean}) => void,
 *   pulseEdge: (from: string, to: string, dir?: ('out'|'in')) => void,
 *   resize: () => void,
 *   setPaused: (paused: boolean) => void,
 *   dispose: () => void
 * }} Spatial mesh controller with state sync, camera presets/focus, layer toggles, packet pulse, and full VRAM disposal.
 * @throws {TypeError} If `container` is not a valid `HTMLElement`.
 */
export function mountSpatialMesh3D(container, getState, onSelect) {
  if (!(container instanceof HTMLElement)) {
    throw new TypeError('mountSpatialMesh3D(container, getState, onSelect) requires an HTMLElement container.');
  }

  let canvas = container.querySelector('canvas[data-mesh3d-canvas]');
  let createdCanvas = false;
  if (!(canvas instanceof HTMLCanvasElement)) {
    canvas = document.createElement('canvas');
    canvas.dataset.mesh3dCanvas = 'true';
    canvas.setAttribute('aria-label', '3D Spatial Agent Mesh');
    container.appendChild(canvas);
    createdCanvas = true;
  }

  let tooltipEl = container.querySelector('#mesh3dTooltip') || document.getElementById('mesh3dTooltip');
  let createdTooltip = false;
  if (!(tooltipEl instanceof HTMLElement)) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'mesh3dTooltip';
    tooltipEl.setAttribute('role', 'status');
    tooltipEl.setAttribute('aria-live', 'polite');
    container.appendChild(tooltipEl);
    createdTooltip = true;
  }

  const renderer = createSafeRenderer(canvas, { alpha: true, maxDpr: 1.5, exposure: 1.24 });
  if (!renderer) {
    return {
      syncState() {},
      focusAgent() {},
      focusStage() {},
      setCameraPreset() {},
      fitCamera() {},
      setLayerVisibility() {},
      pulseEdge() {},
      resize() {},
      setPaused() {},
      dispose() {
        if (createdCanvas && canvas.parentNode === container) canvas.remove();
        if (createdTooltip && tooltipEl.parentNode === container) tooltipEl.remove();
      },
    };
  }

  const hudStyleEl = ensureSpatialHudStyles(container);
  let hudEl = container.querySelector('.mesh3d-hud');
  let createdHud = false;
  if (!(hudEl instanceof HTMLElement)) {
    hudEl = document.createElement('div');
    hudEl.className = 'mesh3d-hud';
    hudEl.setAttribute('role', 'toolbar');
    hudEl.setAttribute('aria-label', '3D Mesh Camera & Stage Controls');
    container.appendChild(hudEl);
    createdHud = true;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050507, 0.013);
  const envTarget = createDarkStudioEnvMap(renderer);
  if (envTarget) scene.environment = envTarget.texture;

  const { width: initW, height: initH } = getContainerSize(container);
  const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 140);
  camera.position.set(...CAMERA_PRESETS.orbital.position);
  renderer.setSize(initW, initH, false);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minDistance = 4.0;
  controls.maxDistance = 32;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(...CAMERA_PRESETS.orbital.target);
  controls.update();

  // Multi-point specular lighting for crisp physical obsidian cortical & soma highlights
  const ambientLight = new THREE.AmbientLight(0x1b151a, 1.0);
  const keyDirLight = new THREE.DirectionalLight(0xfff5f5, 2.2);
  keyDirLight.position.set(10, 16, 10);
  const thalamusPointLight = new THREE.PointLight(0xff2a2a, 4.5, 34, 0.72);
  thalamusPointLight.position.set(0, 0.6, 0);
  const slateBackLight = new THREE.DirectionalLight(0x9aa4b8, 1.2);
  slateBackLight.position.set(-10, 7, -11);
  scene.add(ambientLight, keyDirLight, thalamusPointLight, slateBackLight);

  // ---- Central 3D Brain Connectome & Surgical Telemetry Dais ----
  const BRAIN_CENTER = new THREE.Vector3(0, 0.25, 0);
  const BRAIN_SCALE = 2.6;
  const layerVisibility = { tools: true, skills: true, flow: true };

  const brainAssembly = createBrainCoreAssembly({
    scale: BRAIN_SCALE,
    segW: 48,
    segH: 36,
    synapseCount: 380,
    opacity: 0.44,
    axonalOpacity: 0.72,
    pixelRatio: renderer.getPixelRatio(),
  });
  brainAssembly.group.position.copy(BRAIN_CENTER);
  brainAssembly.group.updateMatrixWorld(true);
  brainAssembly.cortexWireframe.visible = layerVisibility.skills;
  brainAssembly.axonalSystem.mesh.visible = layerVisibility.flow;
  scene.add(brainAssembly.group);

  const daisGroup = new THREE.Group();
  scene.add(daisGroup);

  // Base plane (y = -3.35): Liquid Obsidian Ripple GLSL floor + concentric telemetry rings below brainstem
  const radarFloorY = -3.35;
  const liquidFloorMat = createLiquidRippleFloorMaterial();
  const liquidFloorGeom = new THREE.CircleGeometry(15.2, 96);
  liquidFloorGeom.rotateX(-Math.PI / 2);
  const liquidFloorMesh = new THREE.Mesh(liquidFloorGeom, liquidFloorMat);
  liquidFloorMesh.position.y = radarFloorY - 0.03;
  daisGroup.add(liquidFloorMesh);

  const radarRadii = [2.2, 4.0, 5.9, 7.8, 9.9, 12.2];
  for (let i = 0; i < radarRadii.length; i += 1) {
    const r = radarRadii[i];
    const isMainArc = r === 7.8;
    const ringGeom = new THREE.RingGeometry(r, r + (isMainArc ? 0.045 : 0.022), 112);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isMainArc ? 0xff2a2a : (i % 2 === 0 ? 0x6b141c : 0x2c2f3b),
      transparent: true,
      opacity: isMainArc ? 0.42 : 0.24,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.y = radarFloorY;
    daisGroup.add(ringMesh);
  }

  // Subtle radial telemetry azimuth ticks on base plane
  const radialTickVerts = [];
  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2;
    radialTickVerts.push(
      Math.cos(ang) * 2.2, radarFloorY + 0.005, Math.sin(ang) * 2.2,
      Math.cos(ang) * 12.2, radarFloorY + 0.005, Math.sin(ang) * 12.2
    );
  }
  const radialTickGeom = new THREE.BufferGeometry();
  radialTickGeom.setAttribute('position', new THREE.Float32BufferAttribute(radialTickVerts, 3));
  const radialTicks = new THREE.LineSegments(
    radialTickGeom,
    new THREE.LineBasicMaterial({ color: 0x3b2329, transparent: true, opacity: 0.32 })
  );
  daisGroup.add(radialTicks);

  const floorGlowTex = createRadialGlowTexture('rgba(255, 42, 42, 0.34)', 'rgba(130, 12, 20, 0.12)', 256);
  if (floorGlowTex) {
    const floorGlowGeom = new THREE.PlaneGeometry(14.5, 14.5);
    floorGlowGeom.rotateX(-Math.PI / 2);
    const floorGlowMat = new THREE.MeshBasicMaterial({
      map: floorGlowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const floorGlowMesh = new THREE.Mesh(floorGlowGeom, floorGlowMat);
    floorGlowMesh.position.y = radarFloorY + 0.01;
    daisGroup.add(floorGlowMesh);
  }

  // Dynamic topology, shockwave ripples & streaming packet containers
  const topologyGroup = new THREE.Group();
  const pulseGroup = new THREE.Group();
  scene.add(topologyGroup, pulseGroup);

  const pulseGeom = new THREE.SphereGeometry(0.125, 12, 12);
  const pulseMatReq = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  const pulseMatRes = new THREE.MeshBasicMaterial({ color: 0xf8f4f6 });
  const spinePacketGeom = new THREE.SphereGeometry(0.1, 10, 10);
  const spinePacketMat = new THREE.MeshBasicMaterial({ color: 0xff7a7a });
  const shockwaveGeom = new THREE.TorusGeometry(0.7, 0.025, 8, 42);
  shockwaveGeom.rotateX(Math.PI / 2);

  // Pre-allocated cortical shockwave & active lobe surge vectors
  const brainPulseOrigin = new THREE.Vector3(0, 0, 0);
  const activeBrainLocalPos = new THREE.Vector3(0, 0, 0);
  const activeBrainTargetPos = new THREE.Vector3(0, 0, 0);
  const _tempLocalPulse = new THREE.Vector3();
  let brainPulseAge = 10.0;
  let activeBrainStrength = 0.0;
  let autoPulseCooldown = 0.0;
  let autoShockCooldown = 0.0;

  // Runtime state registries
  const stageMap = new Map();
  const agentMap = new Map();
  const edgeMap = new Map();
  const spineStreamPackets = [];
  const activeShockwaves = [];
  const hitMeshes = [];
  const activePulses = [];
  const activeEntries = [];
  const hotStageIds = new Set();
  const doneStageIds = new Set();
  let currentState = normalizeMeshState(null);
  let selectedAgentName = null;
  let hoveredAgentName = null;
  let activeCameraPreset = 'orbital';
  let activeStageId = null;
  let topologySignature = '';

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timer = new THREE.Timer();
  timer.connect(document);

  let rafId = 0;
  let disposed = false;
  let manualPaused = false;
  let isIntersecting = true;
  let contextLost = false;
  let needsStaticRender = true;
  let elapsed = 0;
  let pointerDownPos = null;
  let pointerHoverDirty = false;
  let pointerHoverClientX = 0;
  let pointerHoverClientY = 0;
  let glideCamPos = null;
  let glideTargetPos = null;

  /**
   * Updates the `.mesh3d-hud` button active states and live telemetry readout.
   * @returns {void}
   */
  function updateHudReadout() {
    if (!hudEl) return;
    const presetBtns = hudEl.querySelectorAll('[data-preset]');
    for (const btn of presetBtns) {
      const isMatch = btn.dataset.preset === activeCameraPreset;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    }
    const stageBtns = hudEl.querySelectorAll('[data-stage-id]');
    for (const btn of stageBtns) {
      const isMatch = btn.dataset.stageId === activeStageId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    }
    const telemetryEl = hudEl.querySelector('.mesh3d-hud-telemetry');
    if (telemetryEl) {
      const nodeCount = currentState.agents.length;
      const activeCount = currentState.runningAgents.size;
      telemetryEl.textContent = activeCount > 0
        ? `${nodeCount} NODES · ${activeCount} ACTIVE · ACESFILMIC`
        : `${nodeCount} NODES · ACESFILMIC`;
    }
  }

  /**
   * Rebuilds the `.mesh3d-hud` overlay toolbar with camera presets, stage jump chips,
   * and live telemetry readout whenever the stage list changes.
   *
   * @param {Array<{id: string, label: string}>} stages - Normalized stage descriptors.
   * @returns {void}
   */
  function renderHudControls(stages) {
    if (!hudEl) return;
    const presetMarkup = Object.entries(CAMERA_PRESETS)
      .map(([key, cfg]) => `<button type="button" class="mesh3d-hud-btn" data-preset="${escapeHtml(key)}" aria-pressed="${key === activeCameraPreset}">${escapeHtml(cfg.label)}</button>`)
      .join('');
    const stageMarkup = stages
      .map((stage, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        return `<button type="button" class="mesh3d-hud-btn" data-stage-id="${escapeHtml(stage.id)}" aria-pressed="${stage.id === activeStageId}">${num} ${escapeHtml(stage.label)}</button>`;
      })
      .join('');

    hudEl.innerHTML = `
      <div class="mesh3d-hud-group mesh3d-hud-presets" aria-label="Camera Presets">${presetMarkup}</div>
      <div class="mesh3d-hud-group mesh3d-hud-stages" aria-label="Stage Jump">${stageMarkup}</div>
      <div class="mesh3d-hud-telemetry" aria-live="polite">${currentState.agents.length} NODES · ACESFILMIC</div>
    `;
    updateHudReadout();
  }

  /**
   * Cancels any in-flight camera preset/focus glide when the user grabs `OrbitControls`.
   * @returns {void}
   */
  function cancelCameraGlide() {
    glideCamPos = null;
    glideTargetPos = null;
  }

  /**
   * Initiates a smooth `THREE.MathUtils.damp` glide (or instant snap under reduced-motion)
   * for both `camera.position` and `controls.target`.
   *
   * @param {THREE.Vector3} nextCamPos - Desired camera world position.
   * @param {THREE.Vector3} nextTargetPos - Desired OrbitControls target coordinate.
   * @returns {void}
   */
  function startCameraGlide(nextCamPos, nextTargetPos) {
    if (reducedMotionMq.matches) {
      camera.position.copy(nextCamPos);
      controls.target.copy(nextTargetPos);
      controls.update();
      glideCamPos = null;
      glideTargetPos = null;
      needsStaticRender = true;
      syncPlayback();
      return;
    }
    glideCamPos = nextCamPos.clone();
    glideTargetPos = nextTargetPos.clone();
    syncPlayback();
  }

  /**
   * Emits an expanding crimson shockwave ring at a 3D coordinate, nudges the
   * Liquid Obsidian floor ripple focal point, and triggers a cortical shockwave
   * across the 3D Brain's gyri/sulci shader.
   *
   * @param {THREE.Vector3} worldPos - Epicenter coordinate for the shockwave ripple.
   * @returns {void}
   */
  function triggerShockwave(worldPos) {
    if (disposed || !worldPos) return;
    liquidFloorMat.uniforms.uPulsePos.value.set(worldPos.x, worldPos.z);
    if (reducedMotionMq.matches) return;

    _tempLocalPulse.copy(worldPos);
    brainAssembly.group.worldToLocal(_tempLocalPulse);
    brainPulseOrigin.copy(_tempLocalPulse);
    brainPulseAge = 0;

    const mat = new THREE.MeshBasicMaterial({
      color: 0xff3b3b,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(shockwaveGeom, mat);
    ring.position.copy(worldPos);
    ring.scale.setScalar(0.35);
    pulseGroup.add(ring);
    activeShockwaves.push({ mesh: ring, mat, age: 0, duration: 0.95 });
    syncPlayback();
  }

  /**
   * Toggles visibility of 3D mesh layers (`tools`, `skills`, `flow`) to match
   * Mesh toolbar layer pills (`Tools`, `Skills`, `Flow`).
   *
   * @param {{tools?: boolean, skills?: boolean, flow?: boolean}} [nextLayers={}] - Layer flags.
   * @returns {void}
   */
  function setLayerVisibility(nextLayers = {}) {
    if (typeof nextLayers.tools === 'boolean') layerVisibility.tools = nextLayers.tools;
    if (typeof nextLayers.skills === 'boolean') layerVisibility.skills = nextLayers.skills;
    if (typeof nextLayers.flow === 'boolean') layerVisibility.flow = nextLayers.flow;

    for (const entry of agentMap.values()) {
      entry.haloMesh.visible = layerVisibility.tools;
      if (entry.surgeRingMesh) {
        entry.surgeRingMesh.visible = layerVisibility.tools && (entry.stateKey === 'active' || entry.stateKey === 'selected');
      }
    }
    for (const stageEntry of stageMap.values()) {
      if (stageEntry.holoRingMesh) stageEntry.holoRingMesh.visible = layerVisibility.tools;
    }
    for (const edge of edgeMap.values()) {
      edge.mesh.visible = layerVisibility.flow;
    }
    for (const sp of spineStreamPackets) {
      sp.mesh.visible = layerVisibility.flow;
    }
    brainAssembly.cortexWireframe.visible = layerVisibility.skills;
    brainAssembly.axonalSystem.mesh.visible = layerVisibility.flow;
    pulseGroup.visible = layerVisibility.flow;
    needsStaticRender = true;
    syncPlayback();
  }

  /**
   * Resets camera framing back to the full brain connectome orbital overview.
   *
   * @returns {void}
   */
  function fitCamera() {
    setCameraPreset('orbital');
  }

  /**
   * Resolves a preset key or label and glides the camera smoothly to that tactical angle.
   *
   * @param {string} preset - Preset identifier (`'orbital'`, `'cortex'`, `'thalamus'`, `'top'`, or display label).
   * @returns {void}
   */
  function setCameraPreset(preset) {
    if (disposed || !preset) return;
    const normalized = String(preset).trim().toLowerCase();
    const matchedEntry = Object.entries(CAMERA_PRESETS).find(
      ([key, cfg]) => key === normalized || cfg.label.toLowerCase() === normalized
    );
    if (!matchedEntry) return;
    const [key, cfg] = matchedEntry;
    activeCameraPreset = key;
    activeStageId = null;
    updateHudReadout();
    startCameraGlide(new THREE.Vector3(...cfg.position), new THREE.Vector3(...cfg.target));
  }

  /**
   * Smoothly glides the camera and OrbitControls target to frame a named cortical stage hub.
   *
   * @param {string} stageName - Stage ID or display label (e.g. `'build'` or `'Build'`).
   * @returns {void}
   */
  function focusStage(stageName) {
    if (disposed || !stageName) return;
    const query = String(stageName).trim().toLowerCase();
    let targetEntry = stageMap.get(query) || null;
    if (!targetEntry) {
      for (const candidate of stageMap.values()) {
        if (candidate.stage.id.toLowerCase() === query || candidate.stage.label.toLowerCase() === query) {
          targetEntry = candidate;
          break;
        }
      }
    }
    if (!targetEntry) return;

    activeStageId = targetEntry.stage.id;
    activeCameraPreset = '';
    updateHudReadout();

    const radial = new THREE.Vector3(
      targetEntry.pos.x - BRAIN_CENTER.x,
      0,
      targetEntry.pos.z - BRAIN_CENTER.z
    );
    if (radial.lengthSq() < 1e-4) radial.set(0, 0, 1);
    radial.normalize();

    const nextTarget = targetEntry.pos.clone().add(new THREE.Vector3(0, 0.35, 0));
    const nextCamPos = targetEntry.pos.clone()
      .addScaledVector(radial, 5.8)
      .add(new THREE.Vector3(0, 2.5, 0));
    triggerShockwave(targetEntry.pos);
    startCameraGlide(nextCamPos, nextTarget);
  }

  /**
   * Applies Neuron Soma shader states, Synaptic Halo Ring harmonic waves,
   * and Axonal Conduit packet speed/luminance across all specialist nodes,
   * cortical stage hubs, and CatmullRom neural pathways.
   *
   * @returns {void}
   */
  function updateVisualStates() {
    for (const [name, entry] of agentMap.entries()) {
      const isSelected = selectedAgentName === name;
      const isRunning = currentState.runningAgents.has(name);
      const isDone = currentState.doneAgents.has(name);
      const isHovered = hoveredAgentName === name;

      let stateKey = 'idle';
      let coreHex = 0x991b1b;
      let coreEmissive = 0x5c0a10;
      let coreOpacity = isHovered ? 0.88 : 0.64;
      let haloHex = isHovered ? 0xff4d4d : STATUS_HEX_IDLE;
      let haloHotHex = isHovered ? 0xffb3b3 : 0x9ca3af;
      let haloActivity = isHovered ? 0.82 : 0.22;
      let haloOpacity = isHovered ? 0.84 : 0.44;
      let emissiveIntensity = isHovered ? 1.2 : 0.68;
      let somaColorHex = isHovered ? 0xe60000 : 0x7f1d1d;
      let somaHotHex = isHovered ? 0xff6b6b : 0xdc2626;
      let somaActivity = isHovered ? 0.82 : 0.25;

      if (isSelected) {
        stateKey = 'selected';
        coreHex = STATUS_HEX_SELECTED;
        coreEmissive = 0xff2a2a;
        coreOpacity = 0.96;
        haloHex = STATUS_HEX_SELECTED;
        haloHotHex = 0xffffff;
        haloActivity = 1.15;
        haloOpacity = 0.96;
        emissiveIntensity = 1.75;
        somaColorHex = 0xff3b3b;
        somaHotHex = 0xffffff;
        somaActivity = isRunning ? 1.38 : 1.05;
      } else if (isRunning) {
        stateKey = 'active';
        coreHex = STATUS_HEX_ACTIVE;
        coreEmissive = 0xff2a2a;
        coreOpacity = 0.96;
        haloHex = STATUS_HEX_ACTIVE;
        haloHotHex = 0xffffff;
        haloActivity = 1.35;
        haloOpacity = 0.95;
        emissiveIntensity = 1.95;
        somaColorHex = 0xff2a2a;
        somaHotHex = 0xffb3b3;
        somaActivity = 1.35;
      } else if (isDone) {
        stateKey = 'done';
        coreHex = STATUS_HEX_DONE;
        coreEmissive = 0xe60000;
        coreOpacity = 0.82;
        haloHex = STATUS_HEX_DONE;
        haloHotHex = 0xffffff;
        haloActivity = 0.65;
        haloOpacity = 0.74;
        emissiveIntensity = 1.1;
        somaColorHex = 0xe60000;
        somaHotHex = STATUS_HEX_DONE;
        somaActivity = 0.6;
      }

      entry.stateKey = stateKey;
      entry.baseActivity = somaActivity;
      entry.baseEmissiveIntensity = emissiveIntensity;

      if (entry.somaMat?.uniforms) {
        entry.somaMat.uniforms.uActivity.value = somaActivity;
        entry.somaMat.uniforms.uSelected.value = isSelected ? 1.0 : 0.0;
        entry.somaMat.uniforms.uColor.value.setHex(somaColorHex);
        entry.somaMat.uniforms.uHot.value.setHex(somaHotHex);
      }
      entry.coreMat.color.setHex(coreHex);
      entry.coreMat.emissive.setHex(coreEmissive);
      entry.coreMat.emissiveIntensity = emissiveIntensity;
      entry.coreMat.opacity = coreOpacity;

      if (entry.haloMat?.uniforms) {
        entry.haloMat.uniforms.uColor.value.setHex(haloHex);
        entry.haloMat.uniforms.uHot.value.setHex(haloHotHex);
        entry.haloMat.uniforms.uActivity.value = haloActivity;
        entry.haloMat.uniforms.uOpacity.value = haloOpacity;
      }

      if (entry.surgeRingMesh && entry.surgeRingMat?.uniforms) {
        const showSurge = isRunning || isSelected;
        entry.surgeRingMesh.visible = layerVisibility.tools && showSurge;
        entry.surgeRingMat.uniforms.uColor.value.setHex(isRunning ? 0xff2a2a : 0xff6b6b);
        entry.surgeRingMat.uniforms.uHot.value.setHex(0xffffff);
        entry.surgeRingMat.uniforms.uActivity.value = isRunning ? 1.4 : 0.95;
        entry.surgeRingMat.uniforms.uOpacity.value = isRunning ? 0.92 : 0.72;
      }
    }

    hotStageIds.clear();
    doneStageIds.clear();
    for (const stageEntry of stageMap.values()) {
      const stageId = stageEntry.stage.id;
      const stageHasActive = currentState.agents.some(
        (a) => a.stageId === stageId && currentState.runningAgents.has(a.name)
      );
      const isFocusedStage = activeStageId === stageId;
      stageEntry.isHot = stageHasActive || isFocusedStage;
      if (stageEntry.isHot) hotStageIds.add(stageId);

      const stageAgents = currentState.agents.filter((a) => a.stageId === stageId);
      if (stageAgents.length > 0 && stageAgents.every((a) => currentState.doneAgents.has(a.name))) {
        doneStageIds.add(stageId);
      }

      if (stageEntry.somaMat?.uniforms) {
        stageEntry.somaMat.uniforms.uActivity.value = stageEntry.isHot ? 1.25 : (stageEntry.index === 0 ? 0.72 : 0.34);
        stageEntry.somaMat.uniforms.uSelected.value = isFocusedStage ? 1.0 : 0.0;
        stageEntry.somaMat.uniforms.uColor.value.setHex(stageEntry.isHot ? 0xff2a2a : (stageEntry.index === 0 ? 0xe60000 : 0x991b1b));
        stageEntry.somaMat.uniforms.uHot.value.setHex(stageEntry.isHot ? 0xffffff : 0xff4d4d);
      }
      if (stageEntry.thalamicCoreMat) {
        stageEntry.thalamicCoreMat.color.setHex(stageEntry.isHot ? 0xffffff : (stageEntry.index === 0 ? 0xff3b3b : 0xb91c1c));
        stageEntry.thalamicCoreMat.emissive.setHex(stageEntry.isHot ? 0xff2a2a : 0x7f1118);
        stageEntry.thalamicCoreMat.emissiveIntensity = stageEntry.isHot ? 2.1 : (stageEntry.index === 0 ? 1.35 : 0.85);
      }
      if (stageEntry.holoRingMat?.uniforms) {
        stageEntry.holoRingMat.uniforms.uColor.value.setHex(stageEntry.isHot ? 0xff2a2a : 0xdc2626);
        stageEntry.holoRingMat.uniforms.uHot.value.setHex(stageEntry.isHot ? 0xffffff : 0xff7070);
        stageEntry.holoRingMat.uniforms.uActivity.value = stageEntry.isHot ? 1.35 : 0.44;
        stageEntry.holoRingMat.uniforms.uOpacity.value = stageEntry.isHot ? 0.94 : 0.48;
      }
    }

    for (const edge of edgeMap.values()) {
      const targetAgent = edge.to.startsWith('agent:')
        ? edge.to.slice(6)
        : (edge.from.startsWith('agent:') ? edge.from.slice(6) : null);
      const fromStageId = edge.from.startsWith('stage:') ? edge.from.slice(6) : null;
      const toStageId = edge.to.startsWith('stage:') ? edge.to.slice(6) : null;

      const isRunningAgent = Boolean(targetAgent && currentState.runningAgents.has(targetAgent));
      const isSelectedOrHover = Boolean(targetAgent && (selectedAgentName === targetAgent || hoveredAgentName === targetAgent));
      const isDoneAgent = Boolean(targetAgent && currentState.doneAgents.has(targetAgent));
      const isConnectedHotStage = Boolean(
        (fromStageId && hotStageIds.has(fromStageId)) || (toStageId && hotStageIds.has(toStageId))
      );
      const isConnectedDoneStage = Boolean(
        (fromStageId && doneStageIds.has(fromStageId)) || (toStageId && doneStageIds.has(toStageId))
      );

      if (!edge.mat?.uniforms) continue;

      if (isRunningAgent) {
        edge.mat.uniforms.uColor.value.setHex(0xff2a2a);
        edge.mat.uniforms.uHot.value.setHex(0xffffff);
        edge.mat.uniforms.uActive.value = 1.4;
        edge.mat.uniforms.uSpeed.value = 2.45;
        edge.mat.uniforms.uOpacity.value = 0.96;
      } else if (isSelectedOrHover) {
        edge.mat.uniforms.uColor.value.setHex(0xff3b3b);
        edge.mat.uniforms.uHot.value.setHex(0xffc2c2);
        edge.mat.uniforms.uActive.value = 1.05;
        edge.mat.uniforms.uSpeed.value = 1.85;
        edge.mat.uniforms.uOpacity.value = 0.88;
      } else if (isConnectedHotStage) {
        edge.mat.uniforms.uColor.value.setHex(0xff2a2a);
        edge.mat.uniforms.uHot.value.setHex(0xffb3b3);
        edge.mat.uniforms.uActive.value = 1.15;
        edge.mat.uniforms.uSpeed.value = 2.1;
        edge.mat.uniforms.uOpacity.value = 0.88;
      } else if (isDoneAgent || isConnectedDoneStage) {
        edge.mat.uniforms.uColor.value.setHex(0xe60000);
        edge.mat.uniforms.uHot.value.setHex(0xff8a8a);
        edge.mat.uniforms.uActive.value = 0.62;
        edge.mat.uniforms.uSpeed.value = 1.4;
        edge.mat.uniforms.uOpacity.value = 0.68;
      } else if (edge.kind === 'spine') {
        edge.mat.uniforms.uColor.value.setHex(0xc81e1e);
        edge.mat.uniforms.uHot.value.setHex(0xff6b6b);
        edge.mat.uniforms.uActive.value = 0.48;
        edge.mat.uniforms.uSpeed.value = 1.45;
        edge.mat.uniforms.uOpacity.value = 0.76;
      } else if (edge.kind === 'thalamocortical') {
        edge.mat.uniforms.uColor.value.setHex(0x991b1b);
        edge.mat.uniforms.uHot.value.setHex(0xff5a5a);
        edge.mat.uniforms.uActive.value = 0.28;
        edge.mat.uniforms.uSpeed.value = 1.25;
        edge.mat.uniforms.uOpacity.value = 0.48;
      } else {
        edge.mat.uniforms.uColor.value.setHex(0x5c5c6b);
        edge.mat.uniforms.uHot.value.setHex(0xdc2626);
        edge.mat.uniforms.uActive.value = 0.12;
        edge.mat.uniforms.uSpeed.value = 0.95;
        edge.mat.uniforms.uOpacity.value = 0.44;
      }
    }

    updateHudReadout();
    needsStaticRender = true;
  }

  /**
   * Rebuilds the 8 anatomical cortical stage hubs, 14 specialist Neuron Somas
   * (smoked-obsidian glass orbs + inner plasma nuclei + synaptic halo rings),
   * curved CatmullRom axonal spine/thalamocortical/dendritic conduits, and
   * continuous spine packet streams whenever the stage/agent roster changes.
   *
   * @param {ReturnType<typeof normalizeMeshState>} state - Normalized mesh state.
   * @returns {void}
   */
  function rebuildTopology(state) {
    disposeObjectTree(topologyGroup);
    topologyGroup.clear();
    stageMap.clear();
    agentMap.clear();
    edgeMap.clear();
    spineStreamPackets.length = 0;
    hitMeshes.length = 0;

    const agentsByStage = new Map();
    for (const stage of state.stages) agentsByStage.set(stage.id, []);
    for (const agent of state.agents) {
      const bucket = agentsByStage.get(agent.stageId) || agentsByStage.get(state.stages[0].id);
      if (bucket) bucket.push(agent);
    }

    // 1. 8 Anatomical Cortical Stage Hubs (Neuron Soma Glass Orbs + Synaptic Halos)
    const stagePosMap = computeBrainStagePositions(state.stages, { scale: BRAIN_SCALE, center: BRAIN_CENTER });
    const clusterShellGeom = new THREE.IcosahedronGeometry(0.35, 2);
    const clusterCoreGeom = new THREE.IcosahedronGeometry(0.16, 2);
    const collarGeom = new THREE.TorusGeometry(0.46, 0.022, 10, 32);
    collarGeom.rotateX(Math.PI / 2);
    const holoRingGeom = new THREE.TorusGeometry(0.72, 0.017, 10, 56);
    const upVec = new THREE.Vector3(0, 1, 0);

    state.stages.forEach((stage, idx) => {
      const pos = stagePosMap.get(stage.id) || BRAIN_CENTER.clone();
      const group = new THREE.Group();
      group.position.copy(pos);

      const isStart = idx === 0;
      const stageSeed = idx / Math.max(1, state.stages.length);
      const somaMat = createNeuronSomaMaterial({
        color: isStart ? 0xe60000 : 0x991b1b,
        obsidianColor: 0x09090e,
        hotColor: 0xff4d4d,
        activity: isStart ? 0.72 : 0.34,
        selected: 0.0,
        opacity: 0.88,
        seed: stageSeed,
      });
      const shellMesh = new THREE.Mesh(clusterShellGeom.clone(), somaMat);
      shellMesh.renderOrder = 2;
      group.add(shellMesh);

      const thalamicCoreMat = new THREE.MeshStandardMaterial({
        color: isStart ? 0xff3b3b : 0xb91c1c,
        emissive: isStart ? 0xff2a2a : 0x7f1118,
        emissiveIntensity: isStart ? 1.55 : 0.95,
        metalness: 0.25,
        roughness: 0.18,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const thalamicCoreMesh = new THREE.Mesh(clusterCoreGeom.clone(), thalamicCoreMat);
      thalamicCoreMesh.renderOrder = 1;
      group.add(thalamicCoreMesh);

      const collarMat = new THREE.MeshStandardMaterial({
        color: isStart ? 0xff2a2a : 0x991b1b,
        emissive: isStart ? 0xff2a2a : 0x6b1018,
        emissiveIntensity: isStart ? 1.4 : 0.85,
        metalness: 0.72,
        roughness: 0.24,
      });
      const collarMesh = new THREE.Mesh(collarGeom.clone(), collarMat);
      group.add(collarMesh);

      // Pulsing synaptic halo ring (kept in XY local space for angular shader waves, tilted via mesh rotation)
      const holoRingMat = createSynapticHaloRingMaterial({
        color: 0xdc2626,
        hotColor: 0xff7070,
        activity: isStart ? 0.72 : 0.44,
        opacity: isStart ? 0.72 : 0.48,
        seed: stageSeed,
      });
      const holoRingMesh = new THREE.Mesh(holoRingGeom.clone(), holoRingMat);
      holoRingMesh.rotation.x = Math.PI / 2;
      holoRingMesh.visible = layerVisibility.tools;
      group.add(holoRingMesh);

      // Subtle tether extending inward into the cortex toward BRAIN_CENTER
      const toCenter = new THREE.Vector3().subVectors(BRAIN_CENTER, pos);
      const distToCenter = toCenter.length();
      if (distToCenter > 0.25) {
        const tetherLen = Math.min(distToCenter * 0.48, 1.15);
        const tetherDir = toCenter.normalize();
        const tetherMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.032, tetherLen, 6),
          new THREE.MeshBasicMaterial({ color: 0x7f1118, transparent: true, opacity: 0.48 })
        );
        tetherMesh.position.copy(tetherDir).multiplyScalar(tetherLen * 0.5);
        tetherMesh.quaternion.setFromUnitVectors(upVec, tetherDir);
        group.add(tetherMesh);
      }

      topologyGroup.add(group);
      stageMap.set(stage.id, { stage, index: idx, pos, group, somaMat, holoRingMesh, holoRingMat, thalamicCoreMat, isHot: false });
    });

    clusterShellGeom.dispose();
    clusterCoreGeom.dispose();
    collarGeom.dispose();
    holoRingGeom.dispose();

    // 2. 14 Specialist Neuron Somas positioned radially outside cortical stage hubs
    const somaShellGeom = new THREE.IcosahedronGeometry(0.27, 2);
    const innerCoreGeom = new THREE.IcosahedronGeometry(0.13, 2);
    const somaHaloGeom = new THREE.TorusGeometry(0.5, 0.017, 10, 48);
    const microOrbGeom = new THREE.IcosahedronGeometry(0.056, 2);
    const hitSphereGeom = new THREE.SphereGeometry(0.64, 10, 10);
    const hitSphereMat = new THREE.MeshBasicMaterial({ visible: false });

    state.stages.forEach((stage) => {
      const bucket = agentsByStage.get(stage.id) || [];
      const stageEntry = stageMap.get(stage.id);
      if (!stageEntry) return;

      bucket.forEach((agent, slotIdx) => {
        const pos = computeBrainAgentPosition(stageEntry.pos, slotIdx, bucket.length, BRAIN_CENTER);
        const group = new THREE.Group();
        group.position.copy(pos);

        const phase = stageEntry.index * 0.7 + slotIdx * 1.3;
        const somaSeed = (stageEntry.index * 0.13 + slotIdx * 0.29) % 1;

        const crystalGroup = new THREE.Group();
        const somaMat = createNeuronSomaMaterial({
          color: 0x7f1d1d,
          obsidianColor: 0x09090e,
          hotColor: 0xdc2626,
          activity: 0.25,
          selected: 0.0,
          opacity: 0.88,
          seed: somaSeed,
        });
        const shellMesh = new THREE.Mesh(somaShellGeom.clone(), somaMat);
        shellMesh.renderOrder = 2;
        shellMesh.userData.agentName = agent.name;

        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x991b1b,
          emissive: 0x5c0a10,
          emissiveIntensity: 0.75,
          metalness: 0.25,
          roughness: 0.18,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const coreMesh = new THREE.Mesh(innerCoreGeom.clone(), coreMat);
        coreMesh.renderOrder = 1;
        coreMesh.userData.agentName = agent.name;

        crystalGroup.add(coreMesh, shellMesh);
        group.add(crystalGroup);

        // Tilted dendritic synaptic halo ring + orbiting micro-synapse orb
        const haloMat = createSynapticHaloRingMaterial({
          color: STATUS_HEX_IDLE,
          hotColor: 0x9ca3af,
          activity: 0.22,
          opacity: 0.44,
          seed: somaSeed,
        });
        const haloMesh = new THREE.Mesh(somaHaloGeom.clone(), haloMat);
        haloMesh.rotation.x = Math.PI / 2 + 0.34;
        haloMesh.rotation.z = (slotIdx % 2 === 0 ? 1 : -1) * 0.24;
        const microOrbMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a });
        const microOrbMesh = new THREE.Mesh(microOrbGeom.clone(), microOrbMat);
        microOrbMesh.position.set(0.5, 0, 0);
        haloMesh.add(microOrbMesh);
        group.add(haloMesh);

        // Secondary orthogonal synaptic surge ring (reveals only while working or selected)
        const surgeRingMat = createSynapticHaloRingMaterial({
          color: 0xff2a2a,
          hotColor: 0xffffff,
          activity: 1.35,
          opacity: 0.9,
          seed: (somaSeed + 0.5) % 1,
        });
        const surgeRingMesh = new THREE.Mesh(somaHaloGeom.clone(), surgeRingMat);
        surgeRingMesh.rotation.x = Math.PI / 2 - 0.82;
        surgeRingMesh.rotation.y = 0.54;
        surgeRingMesh.scale.setScalar(1.26);
        surgeRingMesh.visible = false;
        group.add(surgeRingMesh);

        // Generous invisible raycast hit sphere for effortless hover/click
        const hitMesh = new THREE.Mesh(hitSphereGeom.clone(), hitSphereMat.clone());
        hitMesh.userData.agentName = agent.name;
        group.add(hitMesh);
        hitMeshes.push(hitMesh, shellMesh, coreMesh);

        haloMesh.visible = layerVisibility.tools;

        topologyGroup.add(group);
        agentMap.set(agent.name, {
          agent,
          stage: stageEntry.stage,
          pos,
          baseY: pos.y,
          phase,
          group,
          crystalGroup,
          somaMat,
          coreMat,
          haloMesh,
          haloMat,
          surgeRingMesh,
          surgeRingMat,
          stateKey: 'idle',
          baseActivity: 0.25,
          baseEmissiveIntensity: 0.68,
        });
      });
    });

    somaShellGeom.dispose();
    innerCoreGeom.dispose();
    somaHaloGeom.dispose();
    microOrbGeom.dispose();
    hitSphereGeom.dispose();
    hitSphereMat.dispose();

    // 3. Curved CatmullRom Axonal Spine & Dendritic Conduits
    const resolveEndpoint = (ref) => {
      if (ref.startsWith('stage:')) return stageMap.get(ref.slice(6))?.pos || null;
      if (ref.startsWith('agent:')) return agentMap.get(ref.slice(6))?.pos || null;
      return stageMap.get(ref)?.pos || agentMap.get(ref)?.pos || null;
    };

    for (const conn of state.connections) {
      const fromPos = resolveEndpoint(conn.from);
      const toPos = resolveEndpoint(conn.to);
      if (!fromPos || !toPos) continue;

      const isSpine = conn.kind === 'spine';
      const mid = new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5);
      const radialMid = new THREE.Vector3().subVectors(mid, BRAIN_CENTER);
      if (isSpine) {
        if (radialMid.lengthSq() > 1e-4) {
          radialMid.normalize().multiplyScalar(0.75);
          mid.add(radialMid);
        }
        mid.y += 0.28;
      } else {
        if (radialMid.lengthSq() > 1e-4) {
          radialMid.normalize().multiplyScalar(0.32);
          mid.add(radialMid);
        }
        mid.y += 0.24;
      }

      const curve = new THREE.CatmullRomCurve3([fromPos.clone(), mid, toPos.clone()]);
      const tubeRadius = isSpine ? 0.044 : 0.022;
      const tubeGeom = new THREE.TubeGeometry(curve, isSpine ? 32 : 20, tubeRadius, 8, false);
      const tubeMat = createAxonalConduitMaterial({
        color: isSpine ? 0xc81e1e : 0x5c5c6b,
        hotColor: isSpine ? 0xff6b6b : 0xdc2626,
        active: isSpine ? 0.48 : 0.12,
        opacity: isSpine ? 0.76 : 0.44,
        speed: isSpine ? 1.45 : 0.95,
        phase: (edgeMap.size * 0.23) % 1,
      });
      const tubeMesh = new THREE.Mesh(tubeGeom, tubeMat);
      tubeMesh.visible = layerVisibility.flow;
      topologyGroup.add(tubeMesh);

      const key = `${conn.from}->${conn.to}`;
      edgeMap.set(key, {
        from: conn.from,
        to: conn.to,
        kind: conn.kind,
        curve,
        mesh: tubeMesh,
        mat: tubeMat,
      });

      if (isSpine) {
        const packetMesh = new THREE.Mesh(spinePacketGeom.clone(), spinePacketMat.clone());
        packetMesh.visible = layerVisibility.flow;
        topologyGroup.add(packetMesh);
        spineStreamPackets.push({
          mesh: packetMesh,
          curve,
          progress: (spineStreamPackets.length * 0.27) % 1,
          speed: 0.48,
        });
      }
    }

    // 4. Curved Thalamocortical Projection Conduits connecting Thalamus Nucleus to every Stage Hub
    const thalamusOrigin = new THREE.Vector3(0, BRAIN_CENTER.y - 0.04 * BRAIN_SCALE, -0.05 * BRAIN_SCALE);
    for (const [stageId, stageEntry] of stageMap.entries()) {
      const midThalamo = new THREE.Vector3()
        .addVectors(thalamusOrigin, stageEntry.pos)
        .multiplyScalar(0.5);
      midThalamo.y += 0.48;

      const thalamoCurve = new THREE.CatmullRomCurve3([
        thalamusOrigin.clone(),
        midThalamo,
        stageEntry.pos.clone(),
      ]);
      const thalamoGeom = new THREE.TubeGeometry(thalamoCurve, 24, 0.017, 6, false);
      const thalamoMat = createAxonalConduitMaterial({
        color: 0x991b1b,
        hotColor: 0xff5a5a,
        active: 0.28,
        opacity: 0.48,
        speed: 1.25,
        phase: (stageEntry.index * 0.19) % 1,
      });
      const thalamoMesh = new THREE.Mesh(thalamoGeom, thalamoMat);
      thalamoMesh.visible = layerVisibility.flow;
      topologyGroup.add(thalamoMesh);

      edgeMap.set(`thalamus->stage:${stageId}`, {
        from: 'thalamus',
        to: `stage:${stageId}`,
        kind: 'thalamocortical',
        curve: thalamoCurve,
        mesh: thalamoMesh,
        mat: thalamoMat,
      });
    }

    renderHudControls(state.stages);
  }

  /**
   * Synchronizes the 3D mesh with a new state snapshot (or reads `getState()` / `window.Journey`).
   *
   * @param {Object} [state] - Optional explicit state snapshot.
   * @returns {void}
   */
  function syncState(state) {
    if (disposed) return;
    const raw = state !== undefined
      ? state
      : (typeof getState === 'function' ? getState() : window.Journey?.getState?.());
    currentState = normalizeMeshState(raw);
    if (currentState.selectedAgent !== undefined) {
      selectedAgentName = currentState.selectedAgent;
    }

    const sig = [
      currentState.stages.map((s) => s.id).join(','),
      currentState.agents.map((a) => `${a.name}:${a.stageId}`).join(','),
      currentState.connections.map((c) => `${c.from}>${c.to}`).join(','),
    ].join('|');

    if (sig !== topologySignature) {
      topologySignature = sig;
      rebuildTopology(currentState);
    }
    updateVisualStates();
    syncPlayback();
  }

  /**
   * Spawns an animated action-potential packet pulse along a matching CatmullRom spline edge.
   * Accepts either full endpoint keys (`stage:build`, `agent:Frontend Builder`) or bare names.
   *
   * @param {string} from - Source stage ID or agent name.
   * @param {string} to - Destination stage ID or agent name.
   * @param {('out'|'in')} [dir='out'] - Packet direction for color styling.
   * @returns {void}
   */
  function pulseEdge(from, to, dir = 'out') {
    if (disposed || !from || !to) return;
    const candidates = [
      `${from}->${to}`,
      `stage:${from}->agent:${to}`,
      `agent:${from}->stage:${to}`,
      `stage:${from}->stage:${to}`,
    ];
    let edge = null;
    for (const key of candidates) {
      if (edgeMap.has(key)) {
        edge = edgeMap.get(key);
        break;
      }
    }
    if (!edge) {
      const fallbackPrefix = `agent:${to}`;
      const fallbackSrc = `agent:${from}`;
      for (const candidate of edgeMap.values()) {
        if (candidate.to === fallbackPrefix || candidate.to === fallbackSrc) {
          edge = candidate;
          break;
        }
      }
    }
    if (!edge) return;

    const mesh = new THREE.Mesh(pulseGeom, dir === 'in' ? pulseMatRes : pulseMatReq);
    pulseGroup.add(mesh);
    activePulses.push({
      mesh,
      curve: edge.curve,
      progress: dir === 'in' ? 1 : 0,
      direction: dir === 'in' ? -1 : 1,
      speed: 1.35,
    });
    const burstPt = edge.curve.getPointAt(dir === 'in' ? 1 : 0);
    triggerShockwave(burstPt);
    syncPlayback();
  }

  /**
   * Selects and smoothly glides the camera and OrbitControls target onto a named Neuron Soma.
   *
   * @param {string} name - Exact agent name to focus.
   * @returns {void}
   */
  function focusAgent(name) {
    if (disposed || !name) return;
    const entry = agentMap.get(String(name));
    if (!entry) return;
    selectedAgentName = entry.agent.name;
    activeStageId = entry.stage?.id || null;
    activeCameraPreset = '';
    updateVisualStates();

    const radial = new THREE.Vector3(
      entry.pos.x - BRAIN_CENTER.x,
      0,
      entry.pos.z - BRAIN_CENTER.z
    );
    if (radial.lengthSq() < 1e-4) radial.set(0, 0, 1);
    radial.normalize();
    const nextCamPos = entry.pos.clone()
      .addScaledVector(radial, 4.2)
      .add(new THREE.Vector3(0, 1.6, 0));
    triggerShockwave(entry.pos);
    startCameraGlide(nextCamPos, entry.pos.clone());
  }

  /**
   * Updates the floating `#mesh3dTooltip` element with agent metadata (role, stage, model,
   * and skill count) or hides it when `entry` is `null`.
   *
   * @param {Object|null} entry - Matched agent registry entry, or `null` to hide tooltip.
   * @param {number} clientX - Pointer clientX coordinate.
   * @param {number} clientY - Pointer clientY coordinate.
   * @returns {void}
   */
  function updateTooltip(entry, clientX, clientY) {
    if (!entry) {
      tooltipEl.classList.remove('is-visible');
      tooltipEl.dataset.visible = 'false';
      return;
    }

    const { agent, stage } = entry;
    const isRunning = currentState.runningAgents.has(agent.name);
    const isDone = currentState.doneAgents.has(agent.name);
    const isSelected = selectedAgentName === agent.name;
    const statusLabel = isRunning ? 'RUNNING' : isSelected ? 'SELECTED' : isDone ? 'DONE' : 'IDLE';
    const skillCount = Array.isArray(agent.skills)
      ? agent.skills.length
      : (Number.isFinite(agent.skillCount) ? agent.skillCount : 0);

    tooltipEl.innerHTML = `
      <div class="mesh3d-tt-head">
        <span class="mesh3d-tt-name">${escapeHtml(agent.name)}</span>
        <span class="mesh3d-tt-state">${statusLabel}</span>
      </div>
      <div class="mesh3d-tt-meta">${escapeHtml(agent.role)} · ${escapeHtml(stage?.label || agent.stageId)}</div>
      <div class="mesh3d-tt-model">${escapeHtml(agent.model)} · ${skillCount} ${skillCount === 1 ? 'skill' : 'skills'}</div>
    `;

    const rect = container.getBoundingClientRect();
    const x = Math.min(Math.max(10, clientX - rect.left + 14), Math.max(12, rect.width - 260));
    const y = Math.min(Math.max(10, clientY - rect.top + 14), Math.max(12, rect.height - 104));
    tooltipEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    tooltipEl.classList.add('is-visible');
    tooltipEl.dataset.visible = 'true';
  }

  /**
   * Raycasts interactive Neuron Soma satellites at pointer coordinates.
   *
   * @param {number} clientX - Pointer X coordinate in viewport space.
   * @param {number} clientY - Pointer Y coordinate in viewport space.
   * @returns {Object|null} Matched agent registry entry or `null`.
   */
  function pickAgentAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (!hits.length) return null;
    const agentName = hits[0].object.userData?.agentName;
    return agentName ? (agentMap.get(agentName) || null) : null;
  }

  /**
   * Checks whether the 3D spatial mesh RAF loop should stay paused.
   * @returns {boolean} True when hidden, paused, context-lost, or reduced-motion idle.
   */
  function shouldPauseLoop() {
    if (disposed || manualPaused || contextLost || document.hidden || !isIntersecting) return true;
    if (container.hasAttribute('hidden') || container.offsetParent === null) return true;
    if (reducedMotionMq.matches && activePulses.length === 0 && !glideCamPos && !glideTargetPos) return true;
    return false;
  }

  /**
   * Advances procedural brain shaders, cortical shockwaves, Neuron Soma spins,
   * streaming spine packets, and smooth camera glide (`THREE.MathUtils.damp`)
   * with zero per-frame object allocations, then renders a frame.
   *
   * @param {number} dt - Clamped frame delta in seconds.
   * @returns {void}
   */
  function stepAndRender(dt) {
    elapsed += dt;
    liquidFloorMat.uniforms.uTime.value = elapsed;

    if (dt > 0) {
      brainPulseAge = Math.min(brainPulseAge + dt, 10.0);
    }

    // Track working agents & focus cortical firing onto active brain lobes
    activeEntries.length = 0;
    for (const entry of agentMap.values()) {
      if (entry.stateKey === 'active') activeEntries.push(entry);
    }
    const hasRunning = activeEntries.length > 0;
    const focusEntry = hasRunning
      ? activeEntries[Math.floor(elapsed * 0.8) % activeEntries.length]
      : (selectedAgentName ? agentMap.get(selectedAgentName) : null) ||
        (hoveredAgentName ? agentMap.get(hoveredAgentName) : null);

    const dampDt = Math.max(dt, 0.016);
    if (focusEntry) {
      const stageHost = stageMap.get(focusEntry.stage.id);
      const targetWorld = stageHost ? stageHost.pos : focusEntry.pos;
      _tempLocalPulse.copy(targetWorld);
      brainAssembly.group.worldToLocal(_tempLocalPulse);
      activeBrainTargetPos.copy(_tempLocalPulse);
    } else if (activeStageId && stageMap.has(activeStageId)) {
      _tempLocalPulse.copy(stageMap.get(activeStageId).pos);
      brainAssembly.group.worldToLocal(_tempLocalPulse);
      activeBrainTargetPos.copy(_tempLocalPulse);
    } else {
      activeBrainTargetPos.set(0, 0, 0);
    }

    const targetActiveStrength = hasRunning ? 1.25 : (focusEntry || activeStageId ? 0.55 : 0.0);
    if (dt > 0) {
      activeBrainStrength = THREE.MathUtils.damp(activeBrainStrength, targetActiveStrength, 4.5, dampDt);
      activeBrainLocalPos.x = THREE.MathUtils.damp(activeBrainLocalPos.x, activeBrainTargetPos.x, 5.0, dampDt);
      activeBrainLocalPos.y = THREE.MathUtils.damp(activeBrainLocalPos.y, activeBrainTargetPos.y, 5.0, dampDt);
      activeBrainLocalPos.z = THREE.MathUtils.damp(activeBrainLocalPos.z, activeBrainTargetPos.z, 5.0, dampDt);
    } else {
      activeBrainStrength = targetActiveStrength;
      activeBrainLocalPos.copy(activeBrainTargetPos);
    }

    const activeRatio = currentState.agents.length > 0
      ? currentState.runningAgents.size / currentState.agents.length
      : 0;
    const brainEnergy = 0.72 + activeRatio * 0.85 + activeBrainStrength * 0.25 + (dt > 0 && !reducedMotionMq.matches ? 0.12 * Math.sin(elapsed * 1.4) : 0);
    brainAssembly.update(elapsed, brainPulseOrigin, brainPulseAge, brainEnergy, activeBrainLocalPos, activeBrainStrength);
    thalamusPointLight.intensity = 4.2 + activeBrainStrength * 2.2 + (hasRunning ? 1.4 * Math.sin(elapsed * 5.2) : 0);

    if (!reducedMotionMq.matches) {
      // Automatic action-potential cascade & cortical ripples while agents are actively working
      if (hasRunning && dt > 0) {
        autoPulseCooldown -= dt;
        autoShockCooldown -= dt;
        if (autoPulseCooldown <= 0) {
          autoPulseCooldown = 0.42;
          const firingEntry = activeEntries[Math.floor(elapsed * 2.5) % activeEntries.length];
          if (firingEntry) {
            const thEdge = edgeMap.get(`thalamus->stage:${firingEntry.stage.id}`);
            const delEdge = edgeMap.get(`stage:${firingEntry.stage.id}->agent:${firingEntry.agent.name}`);
            if (thEdge && activePulses.length < 18) {
              const pMesh = new THREE.Mesh(pulseGeom, pulseMatReq);
              pulseGroup.add(pMesh);
              activePulses.push({ mesh: pMesh, curve: thEdge.curve, progress: 0, direction: 1, speed: 1.65 });
            }
            if (delEdge && activePulses.length < 18) {
              const dMesh = new THREE.Mesh(pulseGeom, pulseMatRes);
              pulseGroup.add(dMesh);
              activePulses.push({ mesh: dMesh, curve: delEdge.curve, progress: 0, direction: 1, speed: 1.75 });
            }
          }
        }
        if (autoShockCooldown <= 0) {
          autoShockCooldown = 1.35;
          const shockEntry = activeEntries[Math.floor(elapsed) % activeEntries.length];
          const shockStage = shockEntry ? stageMap.get(shockEntry.stage.id) : null;
          if (shockStage) triggerShockwave(shockStage.pos);
        }
      }

      for (const edge of edgeMap.values()) {
        if (edge.mat?.uniforms?.uTime) {
          edge.mat.uniforms.uTime.value = elapsed;
        }
      }

      for (const stageEntry of stageMap.values()) {
        if (stageEntry.somaMat?.uniforms) {
          stageEntry.somaMat.uniforms.uTime.value = elapsed;
          if (stageEntry.isHot) {
            stageEntry.somaMat.uniforms.uActivity.value = 1.2 + 0.25 * Math.sin(elapsed * 4.8 + stageEntry.index);
          }
        }
        if (stageEntry.holoRingMat?.uniforms) {
          stageEntry.holoRingMat.uniforms.uTime.value = elapsed;
        }
        if (stageEntry.holoRingMesh) {
          stageEntry.holoRingMesh.rotation.z = elapsed * (stageEntry.isHot ? 2.1 : 0.55);
          const pulseScale = stageEntry.isHot
            ? (1.18 + 0.16 * Math.sin(elapsed * 5.2 + stageEntry.index))
            : (1.0 + 0.045 * Math.sin(elapsed * 2.2 + stageEntry.index * 0.8));
          stageEntry.holoRingMesh.scale.setScalar(pulseScale);
        }
      }

      for (const [name, entry] of agentMap.entries()) {
        const isRunning = entry.stateKey === 'active';
        const isSelected = entry.stateKey === 'selected';
        const isHovered = hoveredAgentName === name;
        const spinSpeed = isRunning ? 3.8 : isSelected ? 1.8 : isHovered ? 1.45 : 0.45;

        if (entry.somaMat?.uniforms) {
          entry.somaMat.uniforms.uTime.value = elapsed;
          if (isRunning) {
            entry.somaMat.uniforms.uActivity.value = entry.baseActivity + 0.2 * Math.sin(elapsed * 6.4 + entry.phase);
          }
        }
        if (entry.haloMat?.uniforms) {
          entry.haloMat.uniforms.uTime.value = elapsed;
        }
        if (entry.surgeRingMat?.uniforms) {
          entry.surgeRingMat.uniforms.uTime.value = elapsed;
        }

        entry.crystalGroup.rotation.y = elapsed * (isRunning ? 2.2 : 0.42) + entry.phase;
        entry.haloMesh.rotation.z += spinSpeed * dt;
        entry.group.position.y = entry.baseY + Math.sin(elapsed * (isRunning ? 3.2 : 1.45) + entry.phase) * (isRunning ? 0.11 : 0.055);

        const targetScale = isRunning
          ? (1.28 + 0.12 * Math.sin(elapsed * 6.5 + entry.phase))
          : (isHovered || isSelected ? 1.24 : 1.0);
        const s = THREE.MathUtils.damp(entry.crystalGroup.scale.x, targetScale, 8.0, dampDt);
        entry.crystalGroup.scale.setScalar(s);

        if (entry.surgeRingMesh && entry.surgeRingMesh.visible) {
          entry.surgeRingMesh.rotation.z -= spinSpeed * 1.3 * dt;
          entry.surgeRingMesh.rotation.y += spinSpeed * 0.7 * dt;
          const ringPulse = isRunning ? (1.22 + 0.22 * Math.sin(elapsed * 6.0 + entry.phase)) : 1.18;
          entry.surgeRingMesh.scale.setScalar(ringPulse);
        }

        if (isRunning) {
          entry.coreMat.emissiveIntensity = entry.baseEmissiveIntensity + 0.85 * Math.sin(elapsed * 6.4);
        }
      }

      // Subtle action-potential packets flowing continuously along cortical spine tubes
      const packetBoost = hasRunning ? 1.75 : 1.0;
      for (let i = 0; i < spineStreamPackets.length; i += 1) {
        const sp = spineStreamPackets[i];
        sp.progress = (sp.progress + sp.speed * packetBoost * dt) % 1;
        sp.curve.getPointAt(sp.progress, sp.mesh.position);
      }
    } else {
      for (let i = 0; i < spineStreamPackets.length; i += 1) {
        const sp = spineStreamPackets[i];
        sp.curve.getPointAt(sp.progress, sp.mesh.position);
      }
    }

    // Advance expanding shockwave ripples
    for (let i = activeShockwaves.length - 1; i >= 0; i -= 1) {
      const sw = activeShockwaves[i];
      sw.age += dt;
      const t = sw.age / sw.duration;
      if (t >= 1) {
        pulseGroup.remove(sw.mesh);
        sw.mat.dispose();
        activeShockwaves.splice(i, 1);
        continue;
      }
      sw.mesh.scale.setScalar(0.35 + t * 3.4);
      sw.mat.opacity = 0.85 * (1 - t) * (1 - t);
    }

    // Smooth camera preset / stage / agent glide
    if (glideCamPos) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, glideCamPos.x, 5.2, dampDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, glideCamPos.y, 5.2, dampDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, glideCamPos.z, 5.2, dampDt);
      if (camera.position.distanceTo(glideCamPos) < 0.04) {
        camera.position.copy(glideCamPos);
        glideCamPos = null;
      }
    }
    if (glideTargetPos) {
      controls.target.x = THREE.MathUtils.damp(controls.target.x, glideTargetPos.x, 6.0, dampDt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, glideTargetPos.y, 6.0, dampDt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, glideTargetPos.z, 6.0, dampDt);
      if (controls.target.distanceTo(glideTargetPos) < 0.03) {
        controls.target.copy(glideTargetPos);
        glideTargetPos = null;
      }
    }

    // Advance triggered telemetry pulse bursts along CatmullRom splines
    for (let i = activePulses.length - 1; i >= 0; i -= 1) {
      const p = activePulses[i];
      p.progress += p.direction * p.speed * dt;
      if (p.progress > 1 || p.progress < 0) {
        pulseGroup.remove(p.mesh);
        activePulses.splice(i, 1);
        continue;
      }
      p.curve.getPointAt(p.progress, p.mesh.position);
    }

    controls.enableDamping = !(glideCamPos || glideTargetPos);
    controls.update();

    if (pointerHoverDirty && !disposed) {
      pointerHoverDirty = false;
      const entry = pickAgentAt(pointerHoverClientX, pointerHoverClientY);
      const nextHover = entry ? entry.agent.name : null;
      if (nextHover !== hoveredAgentName) {
        hoveredAgentName = nextHover;
        updateVisualStates();
      }
      canvas.style.cursor = hoveredAgentName ? 'pointer' : 'grab';
      updateTooltip(entry, pointerHoverClientX, pointerHoverClientY);
    }

    renderer.render(scene, camera);
    needsStaticRender = false;
  }

  /**
   * Main RAF loop for the spatial mesh.
   * @returns {void}
   */
  function tick() {
    rafId = 0;
    if (shouldPauseLoop()) {
      if (needsStaticRender && !disposed && !contextLost && !container.hasAttribute('hidden') && container.offsetParent !== null) {
        stepAndRender(0);
      }
      return;
    }
    timer.update();
    const dt = Math.min(timer.getDelta(), 1 / 30);
    stepAndRender(dt);
    rafId = requestAnimationFrame(tick);
  }

  /**
   * Starts or halts the spatial mesh RAF loop based on active visibility and playback state.
   * @returns {void}
   */
  function syncPlayback() {
    if (shouldPauseLoop()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (needsStaticRender && !disposed && !contextLost && !container.hasAttribute('hidden') && container.offsetParent !== null) {
        stepAndRender(0);
      }
      return;
    }
    if (!rafId) {
      timer.update();
      rafId = requestAnimationFrame(tick);
    }
  }

  /**
   * Resizes the WebGL renderer and camera projection when `#mesh3dHost` changes size.
   * @returns {void}
   */
  function resize() {
    if (disposed || contextLost) return;
    const { width, height } = getContainerSize(container);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    needsStaticRender = true;
    syncPlayback();
  }

  /**
   * Pauses or resumes the spatial mesh animation loop.
   * @param {boolean} paused - True to pause, false to resume.
   * @returns {void}
   */
  function setPaused(paused) {
    manualPaused = Boolean(paused);
    syncPlayback();
  }

  // HUD click handler
  const onHudClick = (event) => {
    const btn = event.target?.closest?.('button.mesh3d-hud-btn');
    if (!btn) return;
    if (btn.dataset.preset) {
      setCameraPreset(btn.dataset.preset);
    } else if (btn.dataset.stageId) {
      focusStage(btn.dataset.stageId);
    }
  };

  // Pointer & OrbitControls listeners (raycasting throttled to 1x per animation frame)
  const onPointerMove = (event) => {
    pointerHoverClientX = event.clientX;
    pointerHoverClientY = event.clientY;
    pointerHoverDirty = true;
  };

  const onPointerLeave = () => {
    pointerHoverDirty = false;
    if (hoveredAgentName !== null) {
      hoveredAgentName = null;
      updateVisualStates();
    }
    canvas.style.cursor = 'grab';
    updateTooltip(null, 0, 0);
  };

  const onPointerDown = (event) => {
    pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  const onPointerUp = (event) => {
    if (!pointerDownPos) return;
    const delta = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (delta >= 6) return;

    const entry = pickAgentAt(event.clientX, event.clientY);
    if (!entry) return;

    selectedAgentName = entry.agent.name;
    updateVisualStates();

    if (typeof onSelect === 'function') {
      onSelect(entry.agent.name, entry.agent);
    } else if (window.Journey?.openAgentInspector) {
      window.Journey.openAgentInspector(entry.agent, { stage: entry.stage });
    }
  };

  const onControlsStart = () => {
    cancelCameraGlide();
  };

  const onControlsChange = () => {
    if (reducedMotionMq.matches && !disposed && !contextLost) {
      renderer.render(scene, camera);
    }
  };

  // Window telemetry event handlers
  const onMeshStateEvent = (event) => syncState(event.detail);
  const onMeshSelectEvent = (event) => {
    const detail = event.detail || {};
    selectedAgentName = detail.closed ? null : (detail.name || detail.agent?.name || null);
    updateVisualStates();
    syncPlayback();
  };
  const onMeshStepEvent = (event) => {
    const detail = event.detail || {};
    const agentName = detail.agent || detail.name;
    if (!agentName) return;
    const entry = agentMap.get(String(agentName));
    if (!entry) return;
    const dir = detail.dir === 'in' ? 'in' : 'out';
    pulseEdge(entry.stage.id, entry.agent.name, dir);
  };
  const onKryzenEvent = (event) => {
    const detail = event.detail || {};
    if (!detail.agent) return;
    if (detail.type === 'tool_start' || detail.type === 'step') {
      const entry = agentMap.get(String(detail.agent));
      if (entry) pulseEdge(entry.stage.id, entry.agent.name, 'out');
    }
  };

  const onVisibilityChange = () => syncPlayback();
  const onContextLost = (event) => {
    event.preventDefault();
    contextLost = true;
    syncPlayback();
  };
  const onContextRestored = () => {
    contextLost = false;
    resize();
    syncPlayback();
  };

  canvas.style.cursor = 'grab';
  hudEl.addEventListener('click', onHudClick);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('change', onControlsChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('kryzen:mesh-state', onMeshStateEvent);
  window.addEventListener('kryzen:mesh-select', onMeshSelectEvent);
  window.addEventListener('kryzen:mesh-step', onMeshStepEvent);
  window.addEventListener('kryzen:event', onKryzenEvent);

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isIntersecting = entry ? entry.isIntersecting : true;
      syncPlayback();
    },
    { threshold: 0.01 }
  );
  intersectionObserver.observe(container);

  const attrObserver = new MutationObserver(() => syncPlayback());
  attrObserver.observe(container, { attributes: true, attributeFilter: ['hidden', 'class'] });

  // Initial state hydration
  syncState();

  /**
   * Releases all OrbitControls, HUD nodes, brain shaders, geometries, materials,
   * textures, observers, and event listeners.
   * @returns {void}
   */
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    hudEl.removeEventListener('click', onHudClick);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    controls.removeEventListener('start', onControlsStart);
    controls.removeEventListener('change', onControlsChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('kryzen:mesh-state', onMeshStateEvent);
    window.removeEventListener('kryzen:mesh-select', onMeshSelectEvent);
    window.removeEventListener('kryzen:mesh-step', onMeshStepEvent);
    window.removeEventListener('kryzen:event', onKryzenEvent);

    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    attrObserver.disconnect();
    controls.dispose();

    activePulses.length = 0;
    for (const sw of activeShockwaves) {
      sw.mat.dispose();
    }
    activeShockwaves.length = 0;
    spineStreamPackets.length = 0;
    pulseGeom.dispose();
    pulseMatReq.dispose();
    pulseMatRes.dispose();
    spinePacketGeom.dispose();
    spinePacketMat.dispose();
    shockwaveGeom.dispose();
    liquidFloorMat.dispose();
    brainAssembly.dispose();
    disposeObjectTree(scene);
    if (envTarget && typeof envTarget.dispose === 'function') envTarget.dispose();
    renderer.dispose();

    if (createdCanvas && canvas.parentNode === container) {
      canvas.remove();
    }
    if (createdTooltip && tooltipEl.parentNode === container) {
      tooltipEl.remove();
    }
    if (createdHud && hudEl.parentNode === container) {
      hudEl.remove();
    }
    if (hudStyleEl && hudStyleEl.parentNode === container) {
      hudStyleEl.remove();
    }
  }

  return {
    syncState,
    focusAgent,
    focusStage,
    setCameraPreset,
    fitCamera,
    setLayerVisibility,
    pulseEdge,
    resize,
    setPaused,
    dispose,
  };
}
