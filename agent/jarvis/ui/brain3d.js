/**
 * @fileoverview K.R.Y.Z.E.N Procedural 3D Brain Neural Network (Obsidian & Crimson Connectome).
 *
 * Self-contained Three.js ES module providing:
 *   1. Anatomical cortical hemisphere, cerebellum, and brainstem sculpting with
 *      domain-warped 3D gyri/sulci ridge displacement (`sampleCorticalPoint`,
 *      `sculptCorticalHemisphereGeometry`, `sculptCerebellumGeometry`,
 *      `sculptBrainstemGeometry`).
 *   2. Custom GLSL shaders for semi-translucent obsidian glass/titanium cortex
 *      with crimson sub-surface sulcal luminescence and spherical shockwaves
 *      (`createCorticalCortexMaterial`).
 *   3. Single-draw-call merged white-matter axonal tract network with animated
 *      action-potential spikes (`createAxonalTractSystem`).
 *   4. Single-draw-call GPU synaptic point cloud with asynchronous radial
 *      Gaussian firing glow (`createSynapticCloudPoints`).
 *   5. Complete scalable 3D Brain Connectome assembly (`createBrainCoreAssembly`)
 *      and anatomical stage/agent coordinate mappers (`computeBrainStagePositions`,
 *      `computeBrainAgentPosition`).
 *
 * Strictly imports Three.js from local vendored `/assets/vendor/three.module.js`
 * with zero external CDN dependencies.
 */

import * as THREE from '/assets/vendor/three.module.js';

/** @constant {number} PALETTE_VOID - Deepest obsidian void hex. */
const PALETTE_VOID = 0x050507;
/** @constant {number} PALETTE_OBSIDIAN - Primary dark cortical obsidian hex. */
const PALETTE_OBSIDIAN = 0x07070c;
/** @constant {number} PALETTE_GYRUS - Raised obsidian-slate gyrus crown hex. */
const PALETTE_GYRUS = 0x1c1c28;
/** @constant {number} PALETTE_CRIMSON - Primary K.R.Y.Z.E.N crimson pulse hex. */
const PALETTE_CRIMSON = 0xe60000;
/** @constant {number} PALETTE_HOT - High-energy crimson-coral peak hex. */
const PALETTE_HOT = 0xff3b3b;
/** @constant {number} PALETTE_SPARK - Synaptic peak highlight hex. */
const PALETTE_SPARK = 0xff7a7a;
/** @constant {number} PALETTE_WHITE - Action-potential core white hex. */
const PALETTE_WHITE = 0xffffff;

/**
 * Default ordered pipeline stage identifiers mapped to anatomical brain regions.
 * @type {ReadonlyArray<string>}
 */
const DEFAULT_STAGE_IDS = Object.freeze([
  'start',
  'discover',
  'plan',
  'design',
  'build',
  'verify',
  'launch',
  'grow',
]);

/**
 * Anatomical brain hub anchors at unit brain scale (`scale = 1.0`).
 * Coordinates use `+Z` Anterior (Frontal), `-Z` Posterior (Occipital),
 * `+Y` Dorsal (Crown), `-Y` Ventral (Base), `-X` Left, `+X` Right.
 *
 * @type {Readonly<Record<string, {pos: [number, number, number], lobe: string}>>}
 */
const ANATOMICAL_STAGE_ANCHORS = Object.freeze({
  start: { pos: [0.0, 0.25, 0.35], lobe: 'thalamus-prefrontal' },
  discover: { pos: [-0.94, 0.42, 1.38], lobe: 'left-prefrontal-sensory' },
  plan: { pos: [1.08, 0.68, 0.96], lobe: 'right-dorsolateral-frontal' },
  design: { pos: [1.24, 0.92, -0.34], lobe: 'right-parietal' },
  build: { pos: [-1.22, 0.96, 0.14], lobe: 'left-motor-executive' },
  verify: { pos: [-1.28, -0.26, -0.82], lobe: 'left-temporal-occipital' },
  launch: { pos: [0.82, 0.22, -1.78], lobe: 'right-occipital-pole' },
  grow: { pos: [0.0, -0.86, -1.36], lobe: 'cerebellar-integration' },
});

/**
 * Ordered list of anchor entries used as index-based fallback for custom stage IDs.
 * @type {ReadonlyArray<{pos: [number, number, number], lobe: string}>}
 */
const ORDERED_ANCHOR_SLOTS = Object.freeze(
  DEFAULT_STAGE_IDS.map((id) => ANATOMICAL_STAGE_ANCHORS[id])
);

/**
 * Clamps a numeric value to `[min, max]`.
 *
 * @param {number} value - Input scalar value.
 * @param {number} min - Lower inclusive bound.
 * @param {number} max - Upper inclusive bound.
 * @returns {number} Clamped value inside `[min, max]`.
 */
function clamp(value, min, max) {
  return value < min ? min : (value > max ? max : value);
}

/**
 * Hermite smoothstep interpolation across `[edge0, edge1]`.
 * Supports both ascending (`edge0 < edge1`) and descending (`edge0 > edge1`) edges.
 *
 * @param {number} edge0 - Start edge where output is `0.0`.
 * @param {number} edge1 - End edge where output is `1.0`.
 * @param {number} x - Sample scalar.
 * @returns {number} Smoothly interpolated value in `[0.0, 1.0]`.
 */
function smoothstep(edge0, edge1, x) {
  const span = edge1 - edge0;
  if (Math.abs(span) < 1e-8) return x >= edge1 ? 1.0 : 0.0;
  const t = clamp((x - edge0) / span, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

/**
 * Creates a fast, deterministic Mulberry32 pseudo-random number generator.
 * Ensures identical connectome tracts and synaptic point clouds across sessions.
 *
 * @param {number} [seed=0x4b52595a] - 32-bit integer seed.
 * @returns {function(): number} Generator returning floats uniformly in `[0, 1)`.
 */
function createSeededRng(seed = 0x4b52595a) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic 3D integer lattice hash returning a scalar in `[-1, 1]`.
 *
 * @param {number} ix - Integer X lattice coordinate.
 * @param {number} iy - Integer Y lattice coordinate.
 * @param {number} iz - Integer Z lattice coordinate.
 * @returns {number} Deterministic pseudo-random value in `[-1, 1]`.
 */
function hashLattice3D(ix, iy, iz) {
  let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647)) | 0;
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  n = n ^ (n >>> 16);
  return ((n & 0x7fffffff) / 1073741823.5) - 1.0;
}

/**
 * Smooth trilinearly-interpolated 3D value noise in `[-1, 1]`.
 * Quintic Hermite curves prevent grid-derivative discontinuities during normal computation.
 *
 * @param {number} x - Sample X coordinate.
 * @param {number} y - Sample Y coordinate.
 * @param {number} z - Sample Z coordinate.
 * @returns {number} Smooth 3D noise value in `[-1, 1]`.
 */
function valueNoise3D(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);

  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;

  const ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0);
  const uy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0);
  const uz = fz * fz * fz * (fz * (fz * 6.0 - 15.0) + 10.0);

  const c000 = hashLattice3D(ix, iy, iz);
  const c100 = hashLattice3D(ix + 1, iy, iz);
  const c010 = hashLattice3D(ix, iy + 1, iz);
  const c110 = hashLattice3D(ix + 1, iy + 1, iz);
  const c001 = hashLattice3D(ix, iy, iz + 1);
  const c101 = hashLattice3D(ix + 1, iy, iz + 1);
  const c011 = hashLattice3D(ix, iy + 1, iz + 1);
  const c111 = hashLattice3D(ix + 1, iy + 1, iz + 1);

  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;

  const xy0 = x00 + (x10 - x00) * uy;
  const xy1 = x01 + (x11 - x01) * uy;

  return xy0 + (xy1 - xy0) * uz;
}

/**
 * Evaluates a multi-octave domain-warped cortical gyri/sulci fold pattern in `[0, 1]`.
 * Zero-crossings of smooth 3D noise form meandering sulcal crevices (`0.0`), while
 * intermediate plateaus shape rounded gyral crowns (`1.0`).
 *
 * @param {number} ux - Normalized unit sphere X direction.
 * @param {number} uy - Normalized unit sphere Y direction.
 * @param {number} uz - Normalized unit sphere Z direction.
 * @param {number} hemi - Normalized hemisphere sign (`-1` or `1`).
 * @returns {number} Cortical fold depth in `[0, 1]` (`0` = sulcus, `1` = gyrus ridge).
 */
function evaluateGyriFoldDepth(ux, uy, uz, hemi) {
  // Slight hemisphere asymmetry keeps left and right convolutions organic yet deterministic.
  const px = ux * hemi + 0.085 * hemi;
  const py = uy;
  const pz = uz;

  const wf = 2.35;
  const wx = valueNoise3D(px * wf + 3.1, py * wf - 1.7, pz * wf + 5.4) * 0.34;
  const wy = valueNoise3D(px * wf - 6.2, py * wf + 4.9, pz * wf - 2.8) * 0.34;
  const wz = valueNoise3D(px * wf + 1.4, py * wf + 7.3, pz * wf + 8.1) * 0.34;

  const qx = px + wx;
  const qy = py + wy;
  const qz = pz + wz;

  const n1 = valueNoise3D(qx * 4.85, qy * 4.85, qz * 4.85);
  const n2 = valueNoise3D(qx * 9.35 + 11.4, qy * 9.35 - 5.9, qz * 9.35 + 3.2);
  const n3 = valueNoise3D(qx * 16.2 - 4.7, qy * 16.2 + 9.1, qz * 16.2 - 7.6);

  const primaryRidge = Math.pow(clamp(Math.abs(n1) * 1.48, 0.0, 1.0), 0.56);
  const secondaryRidge = Math.pow(clamp(Math.abs(n2) * 1.52, 0.0, 1.0), 0.64);
  const tertiaryRipple = 0.5 + 0.5 * n3;

  return clamp(primaryRidge * 0.72 + secondaryRidge * 0.22 + tertiaryRipple * 0.06, 0.0, 1.0);
}

/**
 * Classifies an anatomical cortical lobe name from normalized hemisphere direction.
 *
 * @param {number} rawLat - Signed lateral coordinate (`ux * hemi`, `+1` lateral, `-1` medial).
 * @param {number} uy - Normalized dorsal/ventral Y coordinate.
 * @param {number} uz - Normalized anterior/posterior Z coordinate.
 * @returns {string} Anatomical lobe identifier (`frontal` | `occipital` | `temporal` | `medial` | `parietal`).
 */
function classifyCorticalLobe(rawLat, uy, uz) {
  if (rawLat < -0.18) return 'medial';
  if (uz > 0.28) return 'frontal';
  if (uz < -0.42) return 'occipital';
  if (uz >= -0.32 && uz <= 0.42 && uy < -0.06 && rawLat > 0.22) return 'temporal';
  return 'parietal';
}

/**
 * Maps a unit sphere direction `(nx, ny, nz)` onto an anatomically sculpted brain
 * cortical hemisphere (`side = -1` left, `side = +1` right).
 *
 * Coordinate convention:
 * - `+Z`: Anterior (Frontal pole), `-Z`: Posterior (Occipital pole)
 * - `+Y`: Dorsal (Crown), `-Y`: Ventral (Base)
 * - Central longitudinal fissure separates hemispheres around `x = side * 0.08` (~0.16 gap)
 *
 * Purely deterministic in `(side, nx, ny, nz)` so shared vertices along sphere seams
 * never tear or crack.
 *
 * @param {number} [side=-1] - Hemisphere side (`-1` for left, `+1` for right).
 * @param {number} nx - X component of direction vector.
 * @param {number} ny - Y component of direction vector.
 * @param {number} nz - Z component of direction vector.
 * @returns {{position: THREE.Vector3, foldDepth: number, lobe: string}} Sculpted 3D point, fold depth `[0, 1]`, and lobe name.
 * @throws {RangeError} When any direction coordinate is non-finite or the direction vector has zero length.
 */
export function sampleCorticalPoint(side = -1, nx, ny, nz) {
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz)) {
    throw new RangeError('sampleCorticalPoint requires finite (nx, ny, nz) coordinates.');
  }
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-8) {
    throw new RangeError('sampleCorticalPoint requires a non-zero direction vector.');
  }

  const hemi = side < 0 ? -1 : 1;
  const ux = nx / len;
  const uy = ny / len;
  const uz = nz / len;

  // Snap near-zero seam values so phi=0 and phi=2*PI produce bit-identical results.
  const cleanUx = Math.abs(ux) < 1e-12 ? 0.0 : ux;
  const cleanUy = Math.abs(uy) < 1e-12 ? 0.0 : uy;
  const cleanUz = Math.abs(uz) < 1e-12 ? 0.0 : uz;

  const rawLat = cleanUx * hemi;

  // C-infinity softplus flattens medial fissure wall cleanly around x = hemi * 0.08.
  const softPos = 0.5 * (rawLat + Math.sqrt(rawLat * rawLat + 0.008));
  let xMag = 0.08 + softPos * 1.37;
  let y = cleanUy * 1.25;
  let z = cleanUz * 1.92;

  // Frontal lobe anterior taper & downward prefrontal pole curvature (nz > 0.25).
  const frontT = smoothstep(0.25, 1.0, cleanUz);
  xMag *= 1.0 - 0.23 * frontT;
  y *= 1.0 - 0.14 * frontT;
  y -= 0.14 * frontT * smoothstep(0.45, -0.65, cleanUy);

  // Occipital lobe posterior taper & inferior lift so Cerebellum tucks neatly underneath.
  const occT = smoothstep(-0.35, -1.0, cleanUz);
  xMag *= 1.0 - 0.28 * occT;
  y *= 1.0 - 0.11 * occT;
  y += 0.30 * occT * smoothstep(0.35, -0.85, cleanUy);

  // Temporal lobe lateral/ventral bulge (nz in [-0.25, 0.45], ny < 0).
  const tempZ = Math.exp(-Math.pow((cleanUz - 0.08) / 0.33, 2));
  const tempY = smoothstep(0.06, -0.45, cleanUy) * smoothstep(-0.98, -0.38, cleanUy);
  const tempLat = smoothstep(0.05, 0.55, rawLat);
  const tempMask = tempZ * tempY * tempLat;
  xMag += 0.20 * tempMask;
  y -= 0.22 * tempMask;
  z += 0.08 * tempMask;

  // Sylvian fissure (lateral sulcus) oblique indentation above temporal lobe.
  const sylvCenterY = 0.03 - 0.18 * cleanUz;
  const dSylv = (cleanUy - sylvCenterY) / 0.105;
  const sylvBand =
    Math.exp(-dSylv * dSylv) *
    smoothstep(-0.30, 0.02, cleanUz) *
    smoothstep(0.60, 0.20, cleanUz) *
    smoothstep(0.22, 0.70, rawLat);
  xMag -= 0.098 * sylvBand;
  y -= 0.028 * sylvBand;

  // Mild inferior diencephalic concavity where brainstem & thalamus emerge.
  const baseArch =
    smoothstep(-0.45, -0.95, cleanUy) *
    Math.exp(-(rawLat * rawLat) / 0.28 - Math.pow((cleanUz + 0.08) / 0.45, 2));
  y += 0.15 * baseArch;

  // Multi-octave domain-warped 3D gyri/sulci ridge depth.
  let foldDepth = evaluateGyriFoldDepth(cleanUx, cleanUy, cleanUz, hemi);
  foldDepth = clamp(foldDepth * (1.0 - 0.74 * sylvBand), 0.0, 1.0);

  // Attenuate radial displacement on flat medial wall and prevent inward fissure overlap.
  const medialAtten = 0.24 + 0.76 * smoothstep(-0.22, 0.28, rawLat);
  const disp = 0.068 * foldDepth * medialAtten;

  const radX = Math.max(0.0, xMag - 0.08);
  const radLen = Math.hypot(radX, y, z) || 1.0;

  xMag += disp * (radX / radLen) * medialAtten;
  y += disp * (y / radLen);
  z += disp * (z / radLen);

  const lobe = classifyCorticalLobe(rawLat, cleanUy, cleanUz);

  return {
    position: new THREE.Vector3(hemi * xMag, y, z),
    foldDepth,
    lobe,
  };
}

/**
 * Builds an indexed, anatomically sculpted cerebral hemisphere `BufferGeometry`
 * with `aFoldDepth` and `aHemisphere` vertex attributes, recomputed smooth normals,
 * bounding sphere, and `userData.surfaceSamples` for downstream sampling.
 *
 * @param {number} [side=-1] - Hemisphere side (`-1` for left, `+1` for right).
 * @param {number} [segW=72] - Longitudinal sphere tessellation segments (clamped >= 8).
 * @param {number} [segH=54] - Latitudinal sphere tessellation segments (clamped >= 6).
 * @returns {THREE.SphereGeometry} Deformed hemisphere geometry with `aFoldDepth` & `aHemisphere`.
 */
export function sculptCorticalHemisphereGeometry(side = -1, segW = 72, segH = 54) {
  const hemi = side < 0 ? -1 : 1;
  const w = Math.max(8, Math.floor(segW));
  const h = Math.max(6, Math.floor(segH));

  const geometry = new THREE.SphereGeometry(1, w, h);
  const posAttr = geometry.getAttribute('position');
  const count = posAttr.count;

  const foldAttr = new Float32Array(count);
  const hemiAttr = new Float32Array(count);
  const surfaceSamples = [];
  const sampleStride = Math.max(1, Math.floor(count / 420));

  for (let i = 0; i < count; i += 1) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);

    const sampled = sampleCorticalPoint(hemi, nx, ny, nz);
    posAttr.setXYZ(i, sampled.position.x, sampled.position.y, sampled.position.z);
    foldAttr[i] = sampled.foldDepth;
    hemiAttr[i] = hemi;

    if (i % sampleStride === 0) {
      surfaceSamples.push({
        pos: sampled.position.clone(),
        foldDepth: sampled.foldDepth,
        lobe: sampled.lobe,
      });
    }
  }

  posAttr.needsUpdate = true;
  geometry.setAttribute('aFoldDepth', new THREE.BufferAttribute(foldAttr, 1));
  geometry.setAttribute('aHemisphere', new THREE.BufferAttribute(hemiAttr, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.userData.surfaceSamples = surfaceSamples;
  geometry.userData.hemisphere = hemi;

  return geometry;
}

/**
 * Builds a bilobed posterior-inferior cerebellum `BufferGeometry` featuring a
 * central vermis indentation and fine horizontal folia striations (`aFoldDepth`),
 * positioned to tuck cleanly underneath the occipital lobes (`y ~ -0.78`, `z ~ -1.08`).
 *
 * @param {number} [segW=44] - Longitudinal sphere segments (clamped >= 8).
 * @param {number} [segH=32] - Latitudinal sphere segments (clamped >= 6).
 * @returns {THREE.SphereGeometry} Sculpted cerebellum geometry with `aFoldDepth` & `aHemisphere`.
 */
export function sculptCerebellumGeometry(segW = 44, segH = 32) {
  const w = Math.max(8, Math.floor(segW));
  const h = Math.max(6, Math.floor(segH));

  const geometry = new THREE.SphereGeometry(1, w, h);
  const posAttr = geometry.getAttribute('position');
  const count = posAttr.count;

  const foldAttr = new Float32Array(count);
  const hemiAttr = new Float32Array(count);
  const centerY = -0.78;
  const centerZ = -1.08;

  for (let i = 0; i < count; i += 1) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);

    // Bilobed cerebellar hemispheres with recessed central vermis cleft.
    const vermisNotch = 1.0 - 0.17 * Math.exp(-Math.pow(nx / 0.19, 2)) * (ny < 0.35 ? 1.0 : 0.45);
    const lobeBulge = 1.0 + 0.14 * Math.exp(-Math.pow((Math.abs(nx) - 0.56) / 0.34, 2));

    let x = nx * 0.96 * lobeBulge;
    let y = ny * 0.43 * vermisNotch;
    let z = nz * 0.55 * vermisNotch;

    // Gentle flattening on superior tentorial surface and slight anterior tuck.
    if (ny > 0.0) {
      y *= 1.0 - 0.12 * ny;
      z += ny * 0.08;
    }

    // Horizontal folia striations curving subtly across the hemispheres.
    const foliaPhase = ny * 38.0 + Math.sin(nx * 4.4) * 1.15 + Math.cos(nz * 3.1) * 0.4;
    const foliaWave = 0.5 + 0.5 * Math.cos(foliaPhase);
    const foliaDepth = clamp(Math.pow(foliaWave, 0.72), 0.0, 1.0);

    const radLen = Math.hypot(x, y, z) || 1.0;
    const disp = 0.025 * foliaDepth;
    x += disp * (x / radLen);
    y += disp * (y / radLen);
    z += disp * (z / radLen);

    posAttr.setXYZ(i, x, y + centerY, z + centerZ);
    foldAttr[i] = foliaDepth;
    hemiAttr[i] = nx < 0 ? -1 : 1;
  }

  posAttr.needsUpdate = true;
  geometry.setAttribute('aFoldDepth', new THREE.BufferAttribute(foldAttr, 1));
  geometry.setAttribute('aHemisphere', new THREE.BufferAttribute(hemiAttr, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Builds a sculpted brainstem/pons tapering column (`LatheGeometry`) connecting the
 * central thalamus/diencephalon (`y ~ -0.08`) down through the anterior pontine belly
 * (`y ~ -0.68`) to the cervical medulla base (`y ~ -1.66`).
 *
 * @returns {THREE.LatheGeometry} Sculpted brainstem geometry with `aFoldDepth` & `aHemisphere`.
 */
export function sculptBrainstemGeometry() {
  const profileSteps = 26;
  const radialSegments = 28;
  const profile = [];

  for (let i = 0; i <= profileSteps; i += 1) {
    const t = i / profileSteps; // 0 = spinal base (-1.66), 1 = thalamic junction (-0.08)
    const y = -1.66 + t * 1.58;

    // Base taper from slender medulla -> pons bulge -> midbrain peduncles.
    const baseRadius = 0.145 + 0.095 * smoothstep(0.0, 0.92, t);
    const ponsFlare = 0.085 * Math.exp(-Math.pow((t - 0.62) / 0.17, 2));
    const midbrainFlare = 0.055 * smoothstep(0.76, 1.0, t);
    const capTaper = t === 0 || t === 1 ? 0.55 : 1.0;

    const r = (baseRadius + ponsFlare + midbrainFlare) * capTaper;
    profile.push(new THREE.Vector2(r, y));
  }

  const geometry = new THREE.LatheGeometry(profile, radialSegments);
  const posAttr = geometry.getAttribute('position');
  const count = posAttr.count;

  const foldAttr = new Float32Array(count);
  const hemiAttr = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    let x = posAttr.getX(i);
    const y = posAttr.getY(i);
    let z = posAttr.getZ(i);

    const t = clamp((y + 1.66) / 1.58, 0.0, 1.0);
    // Natural posterior sweep down the clivus from thalamus (-0.08) to spinal cord (-0.44).
    const spineSweepZ = -0.44 + 0.36 * smoothstep(0.0, 1.0, t);
    // Prominent anterior belly of the pons around t ~ 0.62 (y ~ -0.68).
    const ponsBelly = Math.exp(-Math.pow((t - 0.62) / 0.16, 2));
    const anteriorMask = smoothstep(-0.05, 0.18, z);

    z += spineSweepZ + 0.13 * ponsBelly * anteriorMask;
    x *= 1.0 + 0.14 * ponsBelly;

    // Subtle longitudinal tract bundles + transverse pontine fiber grooves.
    const angle = Math.atan2(z - spineSweepZ, x);
    const longFiber = 0.5 + 0.5 * Math.cos(angle * 8.0);
    const transFiber = 0.5 + 0.5 * Math.sin(y * 26.0);
    const foldDepth = clamp(0.35 + 0.4 * longFiber * (1.0 - ponsBelly * 0.5) + 0.25 * transFiber * ponsBelly, 0.0, 1.0);

    posAttr.setXYZ(i, x, y, z);
    foldAttr[i] = foldDepth;
    hemiAttr[i] = x < 0 ? -1 : 1;
  }

  posAttr.needsUpdate = true;
  geometry.setAttribute('aFoldDepth', new THREE.BufferAttribute(foldAttr, 1));
  geometry.setAttribute('aHemisphere', new THREE.BufferAttribute(hemiAttr, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Creates a custom GLSL `ShaderMaterial` for the semi-translucent Obsidian & Crimson
 * cortical surface. Renders sculpted dark obsidian glass/titanium gyri crowns, sharp
 * Fresnel rim luminescence, animated crimson sub-surface metabolic waves inside deep
 * sulci (`vFoldDepth < 0.35`), and an expanding spherical shockwave around `uPulseOrigin`.
 *
 * @param {Object} [options={}] - Material configuration overrides.
 * @param {number} [options.energy=0.75] - Metabolic glow & pulse intensity scalar.
 * @param {number} [options.opacity=0.58] - Base cortical shell opacity.
 * @param {THREE.Vector3} [options.pulseOrigin] - Local-space origin of cortical shockwave.
 * @param {number} [options.pulseAge=99.0] - Elapsed shockwave age in seconds (`>= 2.2` inactive).
 * @param {number} [options.obsidianColor=0x07070c] - Deep cortical base obsidian hex.
 * @param {number} [options.gyrusColor=0x1c1c28] - Raised gyrus obsidian-slate hex.
 * @param {number} [options.crimsonColor=0xe60000] - Sub-surface sulcal crimson hex.
 * @param {number} [options.hotColor=0xff3b3b] - Shockwave & hot rim crimson hex.
 * @param {boolean} [options.depthWrite=false] - Whether depth buffer writes are enabled.
 * @returns {THREE.ShaderMaterial} Configured cortical surface shader material.
 */
export function createCorticalCortexMaterial(options = {}) {
  const pulseOrigin =
    options.pulseOrigin instanceof THREE.Vector3
      ? options.pulseOrigin.clone()
      : new THREE.Vector3(0, 0, 0);

  const activePos =
    options.activePos instanceof THREE.Vector3
      ? options.activePos.clone()
      : new THREE.Vector3(0, 0, 0);

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: Number.isFinite(options.energy) ? options.energy : 0.75 },
      uOpacity: { value: Number.isFinite(options.opacity) ? options.opacity : 0.58 },
      uPulseOrigin: { value: pulseOrigin },
      uPulseAge: { value: Number.isFinite(options.pulseAge) ? options.pulseAge : 99.0 },
      uActivePos: { value: activePos },
      uActiveStrength: { value: Number.isFinite(options.activeStrength) ? options.activeStrength : 0.0 },
      uObsidian: { value: new THREE.Color(options.obsidianColor ?? PALETTE_OBSIDIAN) },
      uGyrusColor: { value: new THREE.Color(options.gyrusColor ?? PALETTE_GYRUS) },
      uCrimson: { value: new THREE.Color(options.crimsonColor ?? PALETTE_CRIMSON) },
      uHot: { value: new THREE.Color(options.hotColor ?? PALETTE_HOT) },
    },
    vertexShader: /* glsl */ `
      attribute float aFoldDepth;

      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying float vFoldDepth;

      void main() {
        vLocalPos = position;
        vFoldDepth = aFoldDepth;

        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;

        vec4 mvPosition = viewMatrix * worldPos;
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying float vFoldDepth;

      uniform float uTime;
      uniform float uEnergy;
      uniform float uOpacity;
      uniform vec3 uPulseOrigin;
      uniform float uPulseAge;
      uniform vec3 uActivePos;
      uniform float uActiveStrength;
      uniform vec3 uObsidian;
      uniform vec3 uGyrusColor;
      uniform vec3 uCrimson;
      uniform vec3 uHot;

      void main() {
        vec3 N = normalize(vNormalView);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewPos);

        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.4);

        // Studio upper-front key light & subtle cool rear rim for obsidian glass gyri.
        vec3 keyDir = normalize(vec3(0.32, 0.84, 0.44));
        vec3 fillDir = normalize(vec3(-0.55, 0.28, -0.62));
        float keyDiff = max(dot(N, keyDir), 0.0);
        float fillDiff = max(dot(N, fillDir), 0.0);

        vec3 halfVec = normalize(keyDir + V);
        float crownMask = smoothstep(0.28, 0.96, vFoldDepth);
        float spec = pow(max(dot(N, halfVec), 0.0), 48.0) * (0.38 + 0.62 * crownMask);
        float rimSpec = pow(fresnel, 3.2) * (0.28 + 0.45 * crownMask);

        // Base sculpted obsidian glass material shaded from deep sulcus to raised gyrus crown.
        vec3 baseCol = mix(uObsidian * 0.7, uGyrusColor, crownMask);
        vec3 shaded = baseCol * (0.48 + 0.72 * keyDiff + 0.24 * fillDiff);
        shaded += vec3(0.78, 0.80, 0.88) * (spec * 0.48 + rimSpec * 0.28);

        // Deep sulci crimson sub-surface synaptic luminescence (vFoldDepth < 0.35).
        float sulcus = 1.0 - smoothstep(0.04, 0.38, vFoldDepth);
        float waveA = 0.5 + 0.5 * sin(vLocalPos.z * 3.2 - uTime * 1.85 + sin(vLocalPos.y * 4.1 + vLocalPos.x * 2.7));
        float waveB = 0.5 + 0.5 * cos(vLocalPos.x * 5.2 - vLocalPos.y * 3.6 + uTime * 1.25);
        float metabolic = 0.38 + 0.62 * (waveA * 0.68 + waveB * 0.32);

        // Crisp micro-vascular neural circuit veins tracing cortical folds.
        float veinContour = abs(sin((vLocalPos.x * 9.5 + vLocalPos.z * 7.8) * 1.45 + vFoldDepth * 9.0));
        float microVein = (1.0 - smoothstep(0.0, 0.14, veinContour)) * (0.25 + 0.75 * sulcus);
        float veinPulse = 0.45 + 0.55 * sin(vLocalPos.y * 6.4 - uTime * 2.6 + vLocalPos.z * 4.2);

        vec3 sulcusGlow = uCrimson * sulcus * metabolic * (0.55 + 0.95 * uEnergy);
        sulcusGlow += uHot * pow(sulcus, 2.2) * waveA * 0.44 * uEnergy;
        sulcusGlow += mix(uCrimson, uHot, 0.55) * microVein * veinPulse * (0.45 + 0.65 * uEnergy);

        // Sharp view-space Fresnel rim glow.
        vec3 rimGlow = mix(uCrimson, uHot, fresnel * 0.65) * fresnel * (0.58 + 0.52 * uEnergy);

        // Expanding spherical cortical shockwave around uPulseOrigin driven by uPulseAge.
        float activePulse = step(0.0, uPulseAge) * (1.0 - smoothstep(1.35, 2.2, uPulseAge));
        float waveRadius = max(uPulseAge, 0.0) * 2.25;
        float distToPulse = length(vLocalPos - uPulseOrigin);
        float shockRing = exp(-pow((distToPulse - waveRadius) / 0.32, 2.0)) * activePulse;
        float trailRing = exp(-pow((distToPulse - max(0.0, waveRadius - 0.55)) / 0.22, 2.0)) * activePulse * 0.55;
        vec3 shockGlow = mix(uCrimson, uHot, 0.75) * shockRing * (0.9 + 0.6 * sulcus + 0.5 * fresnel);
        shockGlow += vec3(1.0, 0.72, 0.72) * trailRing * (0.5 + 0.7 * sulcus);

        // Active cortical lobe firing surge (illuminates sulci + dendritic ripples around uActivePos).
        float distActive = length(vLocalPos - uActivePos);
        float activeFocus = exp(-distActive * 1.65) * clamp(uActiveStrength, 0.0, 1.5);
        float firingWave = pow(0.5 + 0.5 * sin(distActive * 15.0 - uTime * 7.2 + vFoldDepth * 5.0), 2.5);
        vec3 activeGlow = uHot * activeFocus * (0.55 + 0.9 * sulcus + 0.85 * firingWave);
        activeGlow += vec3(1.0, 0.82, 0.82) * activeFocus * firingWave * (0.35 + 0.65 * sulcus);

        vec3 finalColor = shaded + sulcusGlow + rimGlow + shockGlow + activeGlow;
        float alpha = clamp(
          uOpacity + fresnel * 0.34 + sulcus * 0.16 * uEnergy + shockRing * 0.32 + activeFocus * 0.28,
          0.0,
          0.98
        );

        gl_FragColor = vec4(finalColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: Boolean(options.depthWrite),
    side: THREE.FrontSide,
  });
}

/**
 * Generates deterministic curved white-matter neural pathways inside the brain and
 * merges all curves into a SINGLE `THREE.LineSegments` object (`1` draw call) with
 * custom per-vertex attributes `aFiberProgress`, `aFiberSeed`, and `aFiberKind`.
 *
 * Tract families:
 * - `kind = 0`: Corpus Callosum commissures bridging Left <-> Right across the fissure.
 * - `kind = 1`: Thalamocortical fibers radiating from central thalamus `(0, -0.05, -0.05)`.
 * - `kind = 2`: Intra-hemispheric association arcs linking frontal, parietal, temporal, and occipital lobes.
 *
 * @param {Object} [options={}] - Axonal tract configuration.
 * @param {number} [options.corpusCallosumCount=48] - Number of inter-hemispheric callosal tracts.
 * @param {number} [options.thalamoCount=72] - Number of thalamocortical radial tracts.
 * @param {number} [options.associationCount=64] - Number of intra-hemispheric association arcs.
 * @param {number} [options.segmentsPerCurve=28] - Tessellation segments per Catmull-Rom curve.
 * @param {number} [options.energy=0.75] - Baseline impulse energy scalar.
 * @param {number} [options.opacity=0.62] - Tract baseline & spike opacity scalar.
 * @param {number} [options.seed=0x41584f4e] - Deterministic RNG seed.
 * @returns {{
 *   mesh: THREE.LineSegments,
 *   material: THREE.ShaderMaterial,
 *   geometry: THREE.BufferGeometry,
 *   paths: Array<{curve: THREE.CatmullRomCurve3, kind: number, seed: number, points: Array<THREE.Vector3>}>
 * }} Single-draw-call axonal tract mesh, shader material, merged geometry, and curve descriptors.
 */
export function createAxonalTractSystem(options = {}) {
  const corpusCallosumCount = Math.max(0, Math.floor(options.corpusCallosumCount ?? 32));
  const thalamoCount = Math.max(0, Math.floor(options.thalamoCount ?? 48));
  const associationCount = Math.max(0, Math.floor(options.associationCount ?? 40));
  const segmentsPerCurve = Math.max(6, Math.floor(options.segmentsPerCurve ?? 20));

  const rng = createSeededRng(options.seed ?? 0x41584f4e);
  const paths = [];

  /**
   * Samples a subcortical cortical point tucked cleanly inside the translucent cortex.
   *
   * @param {number} side - Hemisphere (`-1` or `1`).
   * @param {number} nx - Raw direction X.
   * @param {number} ny - Raw direction Y.
   * @param {number} nz - Raw direction Z.
   * @param {number} [inset=0.86] - Radial inward tuck factor.
   * @returns {THREE.Vector3} Subcortical point inside brain shell.
   */
  const sampleSubcortical = (side, nx, ny, nz, inset = 0.86) => {
    const pt = sampleCorticalPoint(side, nx, ny, nz).position;
    pt.x = side * (0.08 + Math.max(0.0, Math.abs(pt.x) - 0.08) * inset);
    pt.y *= inset;
    pt.z *= inset;
    return pt;
  };

  // 1. Corpus Callosum commissures (Left <-> Right across central fissure).
  for (let i = 0; i < corpusCallosumCount; i += 1) {
    const zRatio = -0.66 + (i / Math.max(1, corpusCallosumCount - 1)) * 1.36 + (rng() - 0.5) * 0.06;
    const ny = 0.14 + rng() * 0.68;
    const nxLat = 0.24 + rng() * 0.68;

    const pLeft = sampleSubcortical(-1, -nxLat, ny, zRatio, 0.84);
    const pRight = sampleSubcortical(1, nxLat, ny + (rng() - 0.5) * 0.12, zRatio + (rng() - 0.5) * 0.14, 0.84);

    // Callosal genu/body/splenium arch across midline x = 0.
    const archY = 0.22 + 0.24 * (1.0 - clamp(zRatio * zRatio, 0.0, 1.0)) + (rng() - 0.5) * 0.06;
    const archZ = zRatio * 0.86;
    const midLeft = new THREE.Vector3(-0.24, archY + 0.05, archZ);
    const midCenter = new THREE.Vector3(0.0, archY, archZ);
    const midRight = new THREE.Vector3(0.24, archY + 0.05, archZ);

    const curve = new THREE.CatmullRomCurve3([pLeft, midLeft, midCenter, midRight, pRight]);
    paths.push({
      curve,
      kind: 0,
      seed: rng(),
      points: curve.getPoints(segmentsPerCurve),
    });
  }

  // 2. Thalamocortical fibers radiating from central thalamus (0, -0.05, -0.05).
  const thalamusCenter = new THREE.Vector3(0, -0.05, -0.05);
  for (let i = 0; i < thalamoCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const theta = rng() * Math.PI * 2;
    const u = -0.32 + rng() * 1.24; // Bias upward/outward into cortical lobes
    const radXY = Math.sqrt(Math.max(0.05, 1.0 - u * u));
    const dirX = Math.abs(Math.cos(theta) * radXY) * side * (0.28 + 0.72 * rng());
    const dirZ = Math.sin(theta) * radXY;

    const origin = thalamusCenter.clone().add(
      new THREE.Vector3(side * (0.08 + rng() * 0.12), (rng() - 0.5) * 0.14, (rng() - 0.5) * 0.18)
    );
    const target = sampleSubcortical(side, dirX, u, dirZ, 0.88);

    // Internal capsule curvature bowing gracefully outward before fanning to cortex.
    const capsuleMid = new THREE.Vector3(
      origin.x * 0.45 + target.x * 0.55,
      origin.y * 0.35 + target.y * 0.65 + 0.14,
      origin.z * 0.5 + target.z * 0.5
    );
    const curve = new THREE.CatmullRomCurve3([origin, capsuleMid, target]);
    paths.push({
      curve,
      kind: 1,
      seed: rng(),
      points: curve.getPoints(segmentsPerCurve),
    });
  }

  // 3. Intra-hemispheric association arcs (frontal <-> parietal <-> temporal <-> occipital).
  const lobeDirections = [
    [0.52, 0.38, 0.76],   // Frontal
    [0.64, 0.72, -0.18],  // Parietal
    [0.82, -0.34, 0.12],  // Temporal
    [0.44, 0.16, -0.88],  // Occipital
  ];
  for (let i = 0; i < associationCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const aIdx = i % lobeDirections.length;
    const bIdx = (aIdx + 1 + Math.floor(rng() * (lobeDirections.length - 1))) % lobeDirections.length;
    const dirA = lobeDirections[aIdx];
    const dirB = lobeDirections[bIdx];

    const pA = sampleSubcortical(
      side,
      side * (dirA[0] + (rng() - 0.5) * 0.26),
      dirA[1] + (rng() - 0.5) * 0.24,
      dirA[2] + (rng() - 0.5) * 0.26,
      0.86
    );
    const pB = sampleSubcortical(
      side,
      side * (dirB[0] + (rng() - 0.5) * 0.26),
      dirB[1] + (rng() - 0.5) * 0.24,
      dirB[2] + (rng() - 0.5) * 0.26,
      0.86
    );

    // Subcortical arcuate fasciculus inward bow.
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    mid.x = side * (0.14 + Math.max(0.0, Math.abs(mid.x) - 0.14) * 0.68);
    mid.y *= 0.76;
    mid.z *= 0.78;

    const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
    paths.push({
      curve,
      kind: 2,
      seed: rng(),
      points: curve.getPoints(segmentsPerCurve),
    });
  }

  // Merge every path into a single LineSegments BufferGeometry (1 draw call).
  const totalVertices = paths.length * segmentsPerCurve * 2;
  const positions = new Float32Array(totalVertices * 3);
  const progressAttr = new Float32Array(totalVertices);
  const seedAttr = new Float32Array(totalVertices);
  const kindAttr = new Float32Array(totalVertices);

  let vOffset = 0;
  for (const path of paths) {
    const pts = path.points;
    for (let s = 0; s < segmentsPerCurve; s += 1) {
      const a = pts[s];
      const b = pts[s + 1];
      const t0 = s / segmentsPerCurve;
      const t1 = (s + 1) / segmentsPerCurve;

      const p0 = vOffset * 3;
      positions[p0] = a.x;
      positions[p0 + 1] = a.y;
      positions[p0 + 2] = a.z;
      progressAttr[vOffset] = t0;
      seedAttr[vOffset] = path.seed;
      kindAttr[vOffset] = path.kind;
      vOffset += 1;

      const p1 = vOffset * 3;
      positions[p1] = b.x;
      positions[p1 + 1] = b.y;
      positions[p1 + 2] = b.z;
      progressAttr[vOffset] = t1;
      seedAttr[vOffset] = path.seed;
      kindAttr[vOffset] = path.kind;
      vOffset += 1;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aFiberProgress', new THREE.BufferAttribute(progressAttr, 1));
  geometry.setAttribute('aFiberSeed', new THREE.BufferAttribute(seedAttr, 1));
  geometry.setAttribute('aFiberKind', new THREE.BufferAttribute(kindAttr, 1));
  geometry.computeBoundingSphere();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: Number.isFinite(options.energy) ? options.energy : 0.75 },
      uActivity: { value: Number.isFinite(options.activity) ? options.activity : 0.0 },
      uOpacity: { value: Number.isFinite(options.opacity) ? options.opacity : 0.62 },
      uCrimson: { value: new THREE.Color(options.crimsonColor ?? PALETTE_CRIMSON) },
      uHot: { value: new THREE.Color(options.hotColor ?? PALETTE_SPARK) },
      uWhite: { value: new THREE.Color(options.whiteColor ?? PALETTE_WHITE) },
    },
    vertexShader: /* glsl */ `
      attribute float aFiberProgress;
      attribute float aFiberSeed;
      attribute float aFiberKind;

      varying float vProgress;
      varying float vSeed;
      varying float vKind;

      void main() {
        vProgress = aFiberProgress;
        vSeed = aFiberSeed;
        vKind = aFiberKind;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vProgress;
      varying float vSeed;
      varying float vKind;

      uniform float uTime;
      uniform float uEnergy;
      uniform float uActivity;
      uniform float uOpacity;
      uniform vec3 uCrimson;
      uniform vec3 uHot;
      uniform vec3 uWhite;

      float wrappedDist(float a, float b) {
        float d = abs(a - b);
        return min(d, 1.0 - d);
      }

      void main() {
        float boost = clamp(uActivity, 0.0, 1.5);
        float speed = (0.28 + vSeed * 0.44 + vKind * 0.08) * (1.0 + boost * 1.45);
        float headA = fract(uTime * speed + vSeed * 7.13);
        float headB = fract(uTime * (speed * 0.76) + vSeed * 3.71 + 0.5);
        float headC = fract(-uTime * (speed * 0.92) + vSeed * 5.29 + 0.25);

        float dA = wrappedDist(vProgress, headA);
        float dB = wrappedDist(vProgress, headB);
        float dC = wrappedDist(vProgress, headC);

        float spikeA = exp(-pow(dA / (0.055 + boost * 0.025), 2.0));
        float spikeB = exp(-pow(dB / 0.045, 2.0)) * (0.65 + boost * 0.35);
        float spikeC = exp(-pow(dC / 0.038, 2.0)) * boost * 0.85;
        float spike = clamp(spikeA + spikeB + spikeC, 0.0, 1.65) * (0.45 + 0.85 * uEnergy + boost * 0.55);

        // Soft structural tract baseline so connectome architecture stays readable.
        float baseGlow = 0.14 + 0.06 * sin(vProgress * 6.28318 + vSeed * 12.0 + uTime * 0.9) + boost * 0.08;
        vec3 col = uCrimson * baseGlow;
        col += mix(uCrimson, uHot, clamp(spike, 0.0, 1.0)) * spike * 0.98;
        col += uWhite * pow(clamp(max(spikeA, spikeC), 0.0, 1.0), 2.6) * (0.62 + boost * 0.55) * (0.4 + 0.6 * uEnergy);

        float alpha = clamp((baseGlow * 0.85 + spike * 0.95) * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.LineSegments(geometry, material);
  mesh.name = 'axonalTracts';

  return { mesh, material, geometry, paths };
}

/**
 * Creates a single `THREE.Points` object (`1` draw call) containing cortical,
 * thalamic, and cerebellar synaptic junctions animated asynchronously in GLSL
 * with soft circular radial Gaussian glows.
 *
 * @param {Object} [options={}] - Synaptic point cloud configuration.
 * @param {number} [options.count=640] - Total number of synaptic points (`>= 16`).
 * @param {number} [options.energy=0.75] - Asynchronous firing intensity scalar.
 * @param {number} [options.opacity=0.88] - Global point cloud opacity scalar.
 * @param {number} [options.pixelRatio] - Device pixel ratio clamp (defaults to `<= 2`).
 * @param {number} [options.seed=0x53594e41] - Deterministic RNG seed.
 * @returns {THREE.Points} Configured synaptic cloud `Points` object.
 */
export function createSynapticCloudPoints(options = {}) {
  const count = Math.max(16, Math.floor(options.count ?? 640));
  const rng = createSeededRng(options.seed ?? 0x53594e41);

  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const kinds = new Float32Array(count);

  const defaultDpr =
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
      ? Math.min(window.devicePixelRatio, 2)
      : 1;
  const pixelRatio = Number.isFinite(options.pixelRatio) ? Math.min(options.pixelRatio, 2) : defaultDpr;

  const cortexQuota = Math.floor(count * 0.75);
  const thalamusQuota = Math.floor(count * 0.12);

  for (let i = 0; i < count; i += 1) {
    let pos;
    let kind = 0;
    let size = 26.0 + rng() * 24.0;

    if (i < cortexQuota) {
      // Cortical hemispheres (left & right), distributed evenly across unit sphere.
      kind = 0;
      const side = i % 2 === 0 ? -1 : 1;
      const z = -1.0 + 2.0 * rng();
      const phi = rng() * Math.PI * 2;
      const rXY = Math.sqrt(Math.max(0.0, 1.0 - z * z));
      const nx = Math.cos(phi) * rXY;
      const ny = Math.sin(phi) * rXY;

      const sampled = sampleCorticalPoint(side, nx, ny, z);
      const depthBias = 0.89 + rng() * 0.11;
      pos = sampled.position;
      pos.x = side * (0.08 + Math.max(0.0, Math.abs(pos.x) - 0.08) * depthBias);
      pos.y *= depthBias;
      pos.z *= depthBias;
    } else if (i < cortexQuota + thalamusQuota) {
      // Central thalamus deep nuclear cluster.
      kind = 1;
      size = 30.0 + rng() * 24.0;
      const u = rng() * 2 - 1;
      const theta = rng() * Math.PI * 2;
      const r = Math.cbrt(rng()) * 0.42;
      const s = Math.sqrt(Math.max(0.0, 1.0 - u * u));
      pos = new THREE.Vector3(
        r * s * Math.cos(theta) * 1.15,
        -0.04 + r * u * 0.78,
        -0.05 + r * s * Math.sin(theta) * 1.05
      );
    } else {
      // Posterior-inferior cerebellar synaptic junctions.
      kind = 2;
      size = 22.0 + rng() * 18.0;
      const u = rng() * 2 - 1;
      const theta = rng() * Math.PI * 2;
      const s = Math.sqrt(Math.max(0.0, 1.0 - u * u));
      const r = 0.84 + rng() * 0.16;
      pos = new THREE.Vector3(
        s * Math.cos(theta) * 0.92 * r,
        -0.78 + u * 0.41 * r,
        -1.08 + s * Math.sin(theta) * 0.52 * r
      );
    }

    const pIdx = i * 3;
    positions[pIdx] = pos.x;
    positions[pIdx + 1] = pos.y;
    positions[pIdx + 2] = pos.z;
    seeds[i] = rng();
    sizes[i] = size;
    kinds[i] = kind;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  geometry.computeBoundingSphere();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: Number.isFinite(options.energy) ? options.energy : 0.75 },
      uOpacity: { value: Number.isFinite(options.opacity) ? options.opacity : 0.88 },
      uPixelRatio: { value: pixelRatio },
      uActivePos: { value: new THREE.Vector3(0, 0, 0) },
      uActiveStrength: { value: 0.0 },
      uCrimson: { value: new THREE.Color(options.crimsonColor ?? PALETTE_CRIMSON) },
      uHot: { value: new THREE.Color(options.hotColor ?? 0xff6b6b) },
      uWhite: { value: new THREE.Color(options.whiteColor ?? PALETTE_WHITE) },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      attribute float aKind;

      varying float vFire;
      varying float vSeed;
      varying float vKind;

      uniform float uTime;
      uniform float uEnergy;
      uniform float uPixelRatio;
      uniform vec3 uActivePos;
      uniform float uActiveStrength;

      void main() {
        vSeed = aSeed;
        vKind = aKind;

        float activeProx = exp(-length(position - uActivePos) * 1.45) * clamp(uActiveStrength, 0.0, 1.5);
        float freq = (1.35 + aSeed * 2.45 + aKind * 0.35) * (1.0 + activeProx * 1.8);
        float wave = 0.5 + 0.5 * sin(uTime * freq + aSeed * 62.8318);
        float burst = pow(wave, max(1.6, 4.2 - activeProx * 1.8));
        vFire = clamp(0.18 + burst * (0.65 + 0.75 * uEnergy) + activeProx * 0.65, 0.0, 1.65);

        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float size = aSize * (0.76 + 0.62 * vFire + activeProx * 0.45);
        gl_PointSize = clamp(size * uPixelRatio / max(-mvPosition.z, 0.25), 2.0, 18.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vFire;
      varying float vSeed;
      varying float vKind;

      uniform float uOpacity;
      uniform vec3 uCrimson;
      uniform vec3 uHot;
      uniform vec3 uWhite;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d2 = dot(uv, uv);
        if (d2 > 0.25) discard;

        float halo = exp(-d2 * 14.5);
        float core = exp(-d2 * 58.0);

        vec3 col = uCrimson * halo * 0.95;
        col += uHot * halo * vFire * 0.65;
        col += uWhite * core * clamp(vFire, 0.0, 1.25) * 0.9;

        float alpha = clamp((halo * 0.55 + core * 0.75) * vFire * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'synapticCloud';
  return points;
}

/**
 * Merges the line segment position buffers of left and right cortical wireframes
 * into a single `THREE.BufferGeometry` so the cortical wireframe renders in 1 draw call.
 *
 * @param {THREE.BufferGeometry} leftGeom - Left hemisphere geometry.
 * @param {THREE.BufferGeometry} rightGeom - Right hemisphere geometry.
 * @returns {THREE.BufferGeometry} Merged wireframe line-segment geometry.
 */
function createMergedCortexWireframeGeometry() {
  const lowL = sculptCorticalHemisphereGeometry(-1, 24, 18);
  const lowR = sculptCorticalHemisphereGeometry(1, 24, 18);
  const wireL = new THREE.EdgesGeometry(lowL, 12);
  const wireR = new THREE.EdgesGeometry(lowR, 12);
  lowL.dispose();
  lowR.dispose();

  const posL = wireL.getAttribute('position').array;
  const posR = wireR.getAttribute('position').array;
  const merged = new Float32Array(posL.length + posR.length);
  merged.set(posL, 0);
  merged.set(posR, posL.length);

  wireL.dispose();
  wireR.dispose();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(merged, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Creates a Fresnel energy `ShaderMaterial` for the central thalamic neural nucleus.
 *
 * @param {number} [energy=0.75] - Baseline energy intensity scalar.
 * @returns {THREE.ShaderMaterial} Configured thalamic core Fresnel shader material.
 */
function createThalamusCoreMaterial(energy = 0.75) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: Number.isFinite(energy) ? energy : 0.75 },
      uCoreColor: { value: new THREE.Color(0x200408) },
      uRimColor: { value: new THREE.Color(PALETTE_CRIMSON) },
      uHotColor: { value: new THREE.Color(PALETTE_SPARK) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      uniform float uTime;

      void main() {
        vLocalPos = position;
        float breathe = 1.0 + 0.04 * sin(uTime * 2.4 + position.y * 4.2 + position.z * 3.1);
        vec4 mvPosition = modelViewMatrix * vec4(position * breathe, 1.0);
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
      uniform float uEnergy;
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform vec3 uHotColor;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.0);
        float scan = 0.5 + 0.5 * sin(vLocalPos.y * 10.0 - uTime * 3.2);
        float pulse = 0.72 + 0.28 * sin(uTime * 2.1);

        vec3 col = mix(uCoreColor, uRimColor, fresnel * (0.85 + 0.3 * scan));
        col += uHotColor * pow(fresnel, 2.8) * (0.5 + 0.45 * scan) * pulse * (0.65 + 0.65 * uEnergy);
        float alpha = clamp((0.35 + fresnel * 0.62) * (0.65 + 0.45 * uEnergy), 0.25, 0.95);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Creates a custom GLSL `ShaderMaterial` for next-gen **Neuron Soma** orbs:
 * a dark translucent smoked-obsidian glass shell enclosing an inner volumetric
 * Fresnel plasma core with animated dendritic ripples along the membrane.
 *
 * Designed for smooth `IcosahedronGeometry(radius, 2)` or `SphereGeometry` somas
 * so nodes read as refined obsidian optical spheres rather than jagged low-poly rocks.
 *
 * @param {Object} [options={}] - Material configuration overrides.
 * @param {number|string|THREE.Color} [options.color=0xe60000] - Primary synaptic core accent color.
 * @param {number|string|THREE.Color} [options.obsidianColor=0x09090e] - Smoked obsidian shell tint.
 * @param {number|string|THREE.Color} [options.hotColor=0xff4d4d] - High-activity plasma rim color.
 * @param {number} [options.activity=0.25] - Normalized synaptic firing level (`0..1.5`).
 * @param {number} [options.selected=0.0] - Selection emphasis boost (`0..1`).
 * @param {number} [options.opacity=0.92] - Shell alpha multiplier (`0..1`).
 * @param {number} [options.seed=0.0] - Per-soma spatial phase offset to desynchronize ripples.
 * @returns {THREE.ShaderMaterial} Configured Neuron Soma shader material.
 */
export function createNeuronSomaMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uActivity: { value: Number.isFinite(options.activity) ? options.activity : 0.25 },
      uSelected: { value: Number.isFinite(options.selected) ? options.selected : 0.0 },
      uOpacity: { value: Number.isFinite(options.opacity) ? options.opacity : 0.92 },
      uSeed: { value: Number.isFinite(options.seed) ? options.seed : 0.0 },
      uObsidian: { value: new THREE.Color(options.obsidianColor ?? 0x09090e) },
      uColor: { value: new THREE.Color(options.color ?? PALETTE_CRIMSON) },
      uHot: { value: new THREE.Color(options.hotColor ?? PALETTE_SPARK) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform float uActivity;
      uniform float uSeed;

      void main() {
        vLocalPos = position;
        float act = clamp(uActivity, 0.0, 1.5);
        float breathe = 1.0 + (0.018 + 0.045 * act) * sin(uTime * (2.6 + act * 2.2) + uSeed * 6.283 + position.y * 5.0);
        vec4 mvPosition = modelViewMatrix * vec4(position * breathe, 1.0);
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
      uniform float uActivity;
      uniform float uSelected;
      uniform float uOpacity;
      uniform float uSeed;
      uniform vec3 uObsidian;
      uniform vec3 uColor;
      uniform vec3 uHot;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.35);
        float act = clamp(uActivity, 0.0, 1.5);
        float sel = clamp(uSelected, 0.0, 1.0);

        // Specular obsidian-glass highlight from studio key light.
        vec3 keyDir = normalize(vec3(0.35, 0.85, 0.42));
        vec3 halfVec = normalize(keyDir + V);
        float spec = pow(max(dot(N, halfVec), 0.0), 56.0);
        float keyDiff = max(dot(N, keyDir), 0.0);

        // Inner volumetric plasma nucleus (strongest toward center, pulsing along dendritic ridges).
        float centerCore = pow(ndotv, 2.6);
        float dendritic = 0.5 + 0.5 * sin(vLocalPos.x * 11.0 + vLocalPos.y * 9.0 - uTime * (2.4 + 2.8 * act) + uSeed * 4.0);
        float plasmaMask = centerCore * (0.42 + 0.58 * dendritic);

        vec3 shell = uObsidian * (0.65 + 0.55 * keyDiff);
        shell += vec3(0.84, 0.86, 0.94) * spec * 0.65;

        vec3 coreGlow = mix(uColor, uHot, clamp(act * 0.65 + sel * 0.35, 0.0, 1.0)) * plasmaMask * (0.48 + 1.05 * act + 0.45 * sel);
        vec3 rimGlow = mix(uColor, uHot, clamp(fresnel * 0.7 + sel * 0.3, 0.0, 1.0)) * fresnel * (0.68 + 0.85 * act + 0.65 * sel);
        vec3 whiteHot = vec3(1.0, 0.88, 0.88) * pow(centerCore, 3.2) * (act * 0.45 + sel * 0.32);

        vec3 finalCol = shell + coreGlow + rimGlow + whiteHot;
        float alpha = clamp(uOpacity * (0.72 + fresnel * 0.28 + plasmaMask * 0.22), 0.12, 0.98);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

/**
 * Creates an animated bioluminescent GLSL `ShaderMaterial` for tubular axonal conduits
 * (`THREE.TubeGeometry`). Renders a sleek smoked-obsidian conduit body with crisp
 * directional action-potential packets streaming along `vUv.x` and radial Fresnel rim light.
 *
 * @param {Object} [options={}] - Material configuration overrides.
 * @param {number|string|THREE.Color} [options.color=0xe60000] - Resting/conduit crimson hue.
 * @param {number|string|THREE.Color} [options.hotColor=0xff6666] - Action-potential core hue.
 * @param {number} [options.active=0.0] - Conduit excitation scalar (`0..1.5`).
 * @param {number} [options.opacity=0.62] - Conduit translucency (`0..1`).
 * @param {number} [options.speed=1.35] - Packet travel frequency multiplier along `vUv.x`.
 * @param {number} [options.phase=0.0] - Initial longitudinal phase offset (`0..1`).
 * @returns {THREE.ShaderMaterial} Configured axonal conduit shader material.
 */
export function createAxonalConduitMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: Number.isFinite(options.active) ? options.active : 0.0 },
      uOpacity: { value: Number.isFinite(options.opacity) ? options.opacity : 0.62 },
      uSpeed: { value: Number.isFinite(options.speed) ? options.speed : 1.35 },
      uPhase: { value: Number.isFinite(options.phase) ? options.phase : 0.0 },
      uColor: { value: new THREE.Color(options.color ?? PALETTE_CRIMSON) },
      uHot: { value: new THREE.Color(options.hotColor ?? 0xff6b6b) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      uniform float uTime;
      uniform float uActive;
      uniform float uOpacity;
      uniform float uSpeed;
      uniform float uPhase;
      uniform vec3 uColor;
      uniform vec3 uHot;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 1.8);
        float act = clamp(uActive, 0.0, 1.5);

        // Two phased traveling synaptic packets along tube length vUv.x.
        float flowRate = uSpeed * (0.55 + act * 0.95);
        float p1 = fract(vUv.x * 1.4 - uTime * flowRate + uPhase);
        float p2 = fract(vUv.x * 1.4 - uTime * flowRate + uPhase + 0.5);
        float spark1 = exp(-pow(min(p1, 1.0 - p1) * 7.2, 2.0));
        float spark2 = exp(-pow(min(p2, 1.0 - p2) * 8.4, 2.0)) * 0.65;
        float spark = clamp(spark1 + spark2, 0.0, 1.25);

        // Soft longitudinal sheath + bright bioluminescent packet cores.
        vec3 sheath = vec3(0.06, 0.06, 0.09) + uColor * (0.22 + 0.34 * rim + 0.32 * act);
        vec3 pulse = mix(uColor, uHot, clamp(0.45 + 0.55 * act, 0.0, 1.0)) * spark * (0.55 + 1.35 * act);
        vec3 coreSpark = vec3(1.0, 0.92, 0.92) * pow(spark, 2.4) * (0.2 + 0.85 * act);

        vec3 col = sheath + pulse + coreSpark;
        float alpha = clamp(uOpacity * (0.28 + rim * 0.38 + spark * (0.42 + 0.58 * act) + act * 0.22), 0.05, 0.98);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Creates a smooth additive angular/radial energy halo `ShaderMaterial` for active
 * cortical beacons, soma receptor rings, and stage firing waves (`THREE.RingGeometry`
 * or `THREE.TorusGeometry`).
 *
 * @param {Object} [options={}] - Material configuration overrides.
 * @param {number|string|THREE.Color} [options.color=0xe60000] - Primary ring crimson accent.
 * @param {number|string|THREE.Color} [options.hotColor=0xff7070] - Inner hot spark highlight.
 * @param {number} [options.activity=0.5] - Excitation intensity (`0..1.5`).
 * @param {number} [options.opacity=0.65] - Overall additive transparency (`0..1`).
 * @param {number} [options.seed=0.0] - Angular offset seed (`0..1`).
 * @returns {THREE.ShaderMaterial} Configured synaptic halo ring shader material.
 */
export function createSynapticHaloRingMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uActivity: { value: Number.isFinite(options.activity) ? options.activity : 0.5 },
      uOpacity: { value: Number.isFinite(options.opacity) ? options.opacity : 0.65 },
      uSeed: { value: Number.isFinite(options.seed) ? options.seed : 0.0 },
      uColor: { value: new THREE.Color(options.color ?? PALETTE_CRIMSON) },
      uHot: { value: new THREE.Color(options.hotColor ?? 0xff7070) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;

      void main() {
        vUv = uv;
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;

      uniform float uTime;
      uniform float uActivity;
      uniform float uOpacity;
      uniform float uSeed;
      uniform vec3 uColor;
      uniform vec3 uHot;

      void main() {
        float angle = atan(vLocalPos.y, vLocalPos.x);
        float act = clamp(uActivity, 0.0, 1.5);
        float sweep = 0.5 + 0.5 * sin(angle * 3.0 - uTime * (2.6 + 2.4 * act) + uSeed * 6.283);
        float fine = 0.5 + 0.5 * cos(angle * 7.0 + uTime * 3.8);
        float intensity = (0.35 + 0.45 * sweep + 0.2 * fine) * (0.45 + 0.9 * act);

        vec3 col = mix(uColor, uHot, sweep * 0.65 + act * 0.25) * intensity;
        float alpha = clamp(uOpacity * (0.32 + 0.68 * sweep) * (0.3 + 0.7 * act), 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Convenience builder assembling a complete, scalable 3D Brain Connectome `THREE.Group`
 * containing sculpted left/right cortical hemispheres, cerebellum, brainstem, glowing
 * thalamic nucleus, merged cortical wireframe, white-matter axonal tracts, and GPU
 * synaptic cloud points, with unified `update()` and VRAM-safe `dispose()` controls.
 *
 * @param {Object} [options={}] - Brain assembly configuration.
 * @param {number} [options.scale=1.0] - Uniform scale factor applied to the assembly group.
 * @param {number} [options.segW=72] - Hemisphere longitudinal tessellation segments.
 * @param {number} [options.segH=54] - Hemisphere latitudinal tessellation segments.
 * @param {number} [options.energy=0.75] - Initial neural activity energy scalar.
 * @param {number} [options.opacity=0.58] - Initial cortical shell opacity.
 * @param {number} [options.synapseCount=640] - Number of GPU synaptic points.
 * @param {number} [options.pixelRatio] - Clamped device pixel ratio for point sizing.
 * @returns {{
 *   group: THREE.Group,
 *   leftHemisphere: THREE.Mesh,
 *   rightHemisphere: THREE.Mesh,
 *   cerebellum: THREE.Mesh,
 *   brainstem: THREE.Mesh,
 *   thalamusCore: THREE.Mesh,
 *   cortexWireframe: THREE.LineSegments,
 *   axonalSystem: ReturnType<typeof createAxonalTractSystem>,
 *   synapticCloud: THREE.Points,
 *   cortexMaterial: THREE.ShaderMaterial,
 *   wireMaterial: THREE.LineBasicMaterial,
 *   axonalMaterial: THREE.ShaderMaterial,
 *   synapticMaterial: THREE.ShaderMaterial,
 *   thalamusMaterial: THREE.ShaderMaterial,
 *   update: function(number=, THREE.Vector3=, number=, number=): void,
 *   dispose: function(): void
 * }} Complete 3D brain assembly, materials, update tick, and teardown helper.
 */
export function createBrainCoreAssembly(options = {}) {
  const scale = Number.isFinite(options.scale) && options.scale > 0 ? options.scale : 1.0;
  const segW = options.segW ?? 46;
  const segH = options.segH ?? 34;
  const energy = Number.isFinite(options.energy) ? options.energy : 0.75;

  const group = new THREE.Group();
  group.name = 'brainCoreAssembly';
  group.scale.setScalar(scale);

  const cortexMaterial = createCorticalCortexMaterial({
    energy,
    opacity: options.opacity ?? 0.58,
  });

  const leftGeom = sculptCorticalHemisphereGeometry(-1, segW, segH);
  const rightGeom = sculptCorticalHemisphereGeometry(1, segW, segH);
  const cerebellumGeom = sculptCerebellumGeometry(44, 32);
  const brainstemGeom = sculptBrainstemGeometry();

  const leftHemisphere = new THREE.Mesh(leftGeom, cortexMaterial);
  leftHemisphere.name = 'leftHemisphere';
  leftHemisphere.renderOrder = 2;

  const rightHemisphere = new THREE.Mesh(rightGeom, cortexMaterial);
  rightHemisphere.name = 'rightHemisphere';
  rightHemisphere.renderOrder = 2;

  const cerebellum = new THREE.Mesh(cerebellumGeom, cortexMaterial);
  cerebellum.name = 'cerebellum';
  cerebellum.renderOrder = 2;

  const brainstem = new THREE.Mesh(brainstemGeom, cortexMaterial);
  brainstem.name = 'brainstem';
  brainstem.renderOrder = 2;

  // Inner glowing thalamic neural nucleus.
  const thalamusGeom = new THREE.SphereGeometry(0.42, 28, 20);
  const thalamusMaterial = createThalamusCoreMaterial(energy);
  const thalamusCore = new THREE.Mesh(thalamusGeom, thalamusMaterial);
  thalamusCore.name = 'thalamusCore';
  thalamusCore.position.set(0, -0.04, -0.05);
  thalamusCore.scale.set(1.18, 0.76, 1.04);
  thalamusCore.renderOrder = 1;

  // Merged sparse cortical ridge wireframe overlay (1 draw call, crisp anatomical contour).
  const wireGeom = createMergedCortexWireframeGeometry();
  const wireMaterial = new THREE.LineBasicMaterial({
    color: PALETTE_CRIMSON,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const cortexWireframe = new THREE.LineSegments(wireGeom, wireMaterial);
  cortexWireframe.name = 'cortexWireframe';
  cortexWireframe.renderOrder = 3;

  // Single-draw-call white-matter axonal tract system.
  const axonalSystem = createAxonalTractSystem({
    energy,
    opacity: options.axonalOpacity ?? 0.62,
  });
  axonalSystem.mesh.renderOrder = 1;

  // Single-draw-call GPU synaptic point cloud.
  const synapticCloud = createSynapticCloudPoints({
    count: options.synapseCount ?? 360,
    energy,
    pixelRatio: options.pixelRatio,
  });
  const synapticMaterial = /** @type {THREE.ShaderMaterial} */ (synapticCloud.material);
  synapticCloud.renderOrder = 4;

  group.add(
    thalamusCore,
    axonalSystem.mesh,
    leftHemisphere,
    rightHemisphere,
    cerebellum,
    brainstem,
    cortexWireframe,
    synapticCloud
  );

  /**
   * Advances all procedural brain shaders for the current animation frame.
   *
   * @param {number} [elapsed=0] - Total elapsed time in seconds.
   * @param {THREE.Vector3|null} [pulseOrigin=null] - Local-space cortical shockwave center.
   * @param {number|null} [pulseAge=null] - Elapsed shockwave age in seconds (`>= 2.2` inactive).
   * @param {number|null} [nextEnergy=null] - Optional updated metabolic energy intensity `[0..2]`.
   * @param {THREE.Vector3|null} [activePos=null] - Local-space active lobe coordinate while working.
   * @param {number|null} [activeStrength=null] - Active firing surge intensity `[0..1.5]`.
   * @returns {void}
   */
  function update(elapsed = 0, pulseOrigin = null, pulseAge = null, nextEnergy = null, activePos = null, activeStrength = null) {
    const t = Number.isFinite(elapsed) ? elapsed : 0;

    cortexMaterial.uniforms.uTime.value = t;
    axonalSystem.material.uniforms.uTime.value = t;
    synapticMaterial.uniforms.uTime.value = t;
    thalamusMaterial.uniforms.uTime.value = t;

    if (pulseOrigin instanceof THREE.Vector3) {
      cortexMaterial.uniforms.uPulseOrigin.value.copy(pulseOrigin);
    }
    if (Number.isFinite(pulseAge)) {
      cortexMaterial.uniforms.uPulseAge.value = pulseAge;
    }
    if (activePos instanceof THREE.Vector3) {
      cortexMaterial.uniforms.uActivePos.value.copy(activePos);
      synapticMaterial.uniforms.uActivePos.value.copy(activePos);
    }
    if (Number.isFinite(activeStrength)) {
      const clampedStrength = clamp(activeStrength, 0, 1.5);
      cortexMaterial.uniforms.uActiveStrength.value = clampedStrength;
      synapticMaterial.uniforms.uActiveStrength.value = clampedStrength;
      axonalSystem.material.uniforms.uActivity.value = clampedStrength;
    }
    if (Number.isFinite(nextEnergy)) {
      cortexMaterial.uniforms.uEnergy.value = nextEnergy;
      axonalSystem.material.uniforms.uEnergy.value = nextEnergy;
      synapticMaterial.uniforms.uEnergy.value = nextEnergy;
      thalamusMaterial.uniforms.uEnergy.value = nextEnergy;
      wireMaterial.opacity = clamp(0.055 + nextEnergy * 0.045, 0.03, 0.18);
    }
  }

  /**
   * Disposes every GPU geometry and ShaderMaterial created by `createBrainCoreAssembly`.
   * Safe to invoke multiple times during component teardown or WebGL context cleanup.
   *
   * @returns {void}
   */
  function dispose() {
    leftGeom.dispose();
    rightGeom.dispose();
    cerebellumGeom.dispose();
    brainstemGeom.dispose();
    thalamusGeom.dispose();
    wireGeom.dispose();
    axonalSystem.geometry.dispose();
    synapticCloud.geometry.dispose();

    cortexMaterial.dispose();
    wireMaterial.dispose();
    axonalSystem.material.dispose();
    synapticMaterial.dispose();
    thalamusMaterial.dispose();
  }

  return {
    group,
    leftHemisphere,
    rightHemisphere,
    cerebellum,
    brainstem,
    thalamusCore,
    cortexWireframe,
    axonalSystem,
    synapticCloud,
    cortexMaterial,
    wireMaterial,
    axonalMaterial: axonalSystem.material,
    synapticMaterial,
    thalamusMaterial,
    update,
    dispose,
  };
}

/**
 * Maps an array of pipeline stages (defaulting to the 8 K.R.Y.Z.E.N stages
 * `start`, `discover`, `plan`, `design`, `build`, `verify`, `launch`, `grow`)
 * to anatomically meaningful 3D coordinates around/inside the scaled brain.
 *
 * At the default `scale = 2.6` for the Spatial Mesh, the brain & stage hubs span
 * roughly `9–11` world units. Extra stages beyond 8 are distributed deterministically
 * along a superior cortical dorsal arc.
 *
 * @param {Array<string|{id?: string}>} [stages] - Pipeline stage descriptors or IDs.
 * @param {number|{scale?: number, center?: THREE.Vector3}} [scaleOrOptions=2.6] - Uniform scale or `{ scale, center }`.
 * @returns {Map<string, THREE.Vector3>} Map of stage ID -> scaled world `THREE.Vector3`.
 */
export function computeBrainStagePositions(stages, scaleOrOptions = 2.6) {
  const scale =
    typeof scaleOrOptions === 'number'
      ? (Number.isFinite(scaleOrOptions) && scaleOrOptions > 0 ? scaleOrOptions : 2.6)
      : (Number.isFinite(scaleOrOptions?.scale) && scaleOrOptions.scale > 0 ? scaleOrOptions.scale : 2.6);

  const center =
    typeof scaleOrOptions === 'object' && scaleOrOptions?.center instanceof THREE.Vector3
      ? scaleOrOptions.center
      : new THREE.Vector3(0, 0, 0);

  const sourceStages = Array.isArray(stages) ? stages : DEFAULT_STAGE_IDS;
  const result = new Map();

  const extraTotal = Math.max(0, sourceStages.length - ORDERED_ANCHOR_SLOTS.length);

  sourceStages.forEach((entry, idx) => {
    const rawId = typeof entry === 'string' ? entry : entry?.id;
    const stageId = typeof rawId === 'string' && rawId.trim() ? rawId.trim() : `stage-${idx}`;
    const normalizedId = stageId.toLowerCase();

    let baseCoord;
    if (Object.prototype.hasOwnProperty.call(ANATOMICAL_STAGE_ANCHORS, normalizedId)) {
      baseCoord = ANATOMICAL_STAGE_ANCHORS[normalizedId].pos;
    } else if (idx < ORDERED_ANCHOR_SLOTS.length) {
      baseCoord = ORDERED_ANCHOR_SLOTS[idx].pos;
    } else {
      // Distribute extra stages (> 8) deterministically along a cortical dorsal arc.
      const extraIdx = idx - ORDERED_ANCHOR_SLOTS.length;
      const t = (extraIdx + 1) / (extraTotal + 1);
      const side = extraIdx % 2 === 0 ? -1 : 1;
      const nz = 0.72 - t * 1.44;
      const ny = 0.74 + Math.sin(t * Math.PI) * 0.24;
      const nx = side * (0.48 + 0.28 * Math.sin(t * Math.PI));
      const pt = sampleCorticalPoint(side, nx, ny, nz).position;
      baseCoord = [pt.x * 1.06, pt.y * 1.06, pt.z * 1.06];
    }

    result.set(
      stageId,
      new THREE.Vector3(
        center.x + baseCoord[0] * scale,
        center.y + baseCoord[1] * scale,
        center.z + baseCoord[2] * scale
      )
    );
  });

  return result;
}

/**
 * Places a specialist agent neuron soma radially outward (`~1.55–2.25` units) from its
 * host cortical stage hub along the outward cortical normal from `brainCenter`, applying
 * a deterministic tangential and vertical fan spread so adjacent agent somas and HUD
 * badges never overlap.
 *
 * @param {THREE.Vector3} stagePos - World coordinates of the host cortical stage hub.
 * @param {number} [slotIdx=0] - Zero-based index of this agent among siblings on the same stage.
 * @param {number} [siblingCount=1] - Total number of agents attached to the host stage.
 * @param {THREE.Vector3} [brainCenter] - World center of the brain (defaults to `(0, 0, 0)`).
 * @returns {THREE.Vector3} World coordinates for the specialist agent neuron soma.
 * @throws {TypeError} When `stagePos` is not a valid `THREE.Vector3` or coordinate object.
 */
export function computeBrainAgentPosition(stagePos, slotIdx = 0, siblingCount = 1, brainCenter = undefined) {
  if (!stagePos || !Number.isFinite(stagePos.x) || !Number.isFinite(stagePos.y) || !Number.isFinite(stagePos.z)) {
    throw new TypeError('computeBrainAgentPosition requires a valid stagePos Vector3.');
  }

  const center =
    brainCenter && Number.isFinite(brainCenter.x) && Number.isFinite(brainCenter.y) && Number.isFinite(brainCenter.z)
      ? brainCenter
      : new THREE.Vector3(0, 0, 0);

  const count = Math.max(1, Math.floor(siblingCount));
  const slot = clamp(Math.floor(slotIdx), 0, count - 1);

  const radial = new THREE.Vector3(
    stagePos.x - center.x,
    stagePos.y - center.y,
    stagePos.z - center.z
  );

  // If the hub sits very close to brainCenter (e.g., central thalamus), project anterior-dorsally.
  if (radial.lengthSq() < 1e-4) {
    radial.set(0.0, 0.58, 0.81);
  }
  radial.normalize();

  // Build an orthonormal local frame (radial, tangent, bitangent).
  const refUp = Math.abs(radial.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3().crossVectors(refUp, radial).normalize();
  const bitangent = new THREE.Vector3().crossVectors(radial, tangent).normalize();

  const centeredSlot = slot - (count - 1) / 2;
  const spreadAngle = centeredSlot * 0.62;

  const outwardDir = new THREE.Vector3()
    .addScaledVector(radial, Math.cos(spreadAngle))
    .addScaledVector(tangent, Math.sin(spreadAngle) * 0.88)
    .normalize();

  // Radial offset in [1.55, 2.25] units with alternating depth tier to avoid badge overlap.
  const offsetDist = count === 1 ? 1.75 : clamp(1.62 + (slot % 2) * 0.36 + Math.abs(centeredSlot) * 0.14, 1.55, 2.25);
  const verticalFan =
    count === 1
      ? 0.32
      : 0.24 + centeredSlot * 0.44 + (slot % 2) * 0.18;

  return new THREE.Vector3(
    stagePos.x + outwardDir.x * offsetDist + bitangent.x * verticalFan,
    stagePos.y + outwardDir.y * offsetDist + bitangent.y * verticalFan,
    stagePos.z + outwardDir.z * offsetDist + bitangent.z * verticalFan
  );
}
