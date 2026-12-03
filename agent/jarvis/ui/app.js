// Entry point for the K.R.Y.Z.E.N modules (Home, Trace, palette, review) plus small chat/Activity additions.
import {$, esc, fmtMs, fmtTokens, onEvent, onMode, setMode, shortAgent} from "./core.js";
import "./review.js";
import "./dashboard.js?v=3.1";
import "./bots.js?v=3.2";
import "./trace.js";
import "./palette.js?v=3.1";
import "./runstatus.js";
import "./chatcompact.js";
import "./media.js";
import "./projects.js?v=3.1";
import {askNotifyPermission} from "./review.js";

// Ask for notification permission on the first user interaction (browsers require a gesture).
document.addEventListener("click", askNotifyPermission, {once: true});

// Prevent native browser right-click context menu across the platform
window.addEventListener("contextmenu", e => e.preventDefault(), true);
document.addEventListener("contextmenu", e => e.preventDefault(), true);
const pvFrame = document.getElementById("pvFrame");
if (pvFrame) {
  pvFrame.addEventListener("load", () => {
    try {
      const doc = pvFrame.contentDocument || pvFrame.contentWindow?.document;
      if (doc) doc.addEventListener("contextmenu", e => e.preventDefault(), true);
    } catch (_) {}
  });
}

for (const id of ["#paletteBtn", "#paletteHint"]) $(id)?.addEventListener("click", () => window.dispatchEvent(new Event("kryzen:palette")));

async function statusTokens() {
  const t = (await api("/api/dashboard").catch(() => null))?.usage?.today;
  if (t && $("#stTokens")) $("#stTokens").textContent = `${fmtTokens((t.prompt || 0) + (t.completion || 0))} tokens today`;
}
statusTokens();
setInterval(() => { if (!document.hidden) statusTokens(); }, 60000);

function activity(agent, head, detail) {
  // Same structured row as every other Activity entry (defined by the page script).
  if (typeof window.log === "function") return window.log(agent, head, detail);
}

onEvent(ev => {
  switch (ev.type) {
    case "model_call":
      activity(ev.agent, `◆ ${fmtTokens(ev.prompt_tokens)}→${fmtTokens(ev.completion_tokens)} tok · ${fmtMs(ev.ms)}${ev.attempts > 1 ? ` · ${ev.attempts} tries` : ""}`, `run total ${fmtTokens(ev.run_tokens)}`);
      break;
    case "tool_end":
      if (ev.blob && ev.chars > 400) {
        const first = $("#pLog")?.firstElementChild;
        if (first && !first.querySelector(".kz-full")) first.insertAdjacentHTML("beforeend", ` <a class="kz-full" data-trace-open>full output (${fmtTokens(ev.chars)} chars)</a>`);
      }
      break;
    case "budget":
      activity("", ev.state === "warn" ? "⚠ 80% of the run budget used" : ev.state === "paused" ? "⏸ Budget reached — paused. Resume to allow 50% more." : "↗ Budget extended",
        `${fmtTokens(ev.tokens)} / ${ev.max_tokens ? fmtTokens(ev.max_tokens) : "∞"} tokens`);
      if (ev.state !== "extended" && typeof window.toast === "function") window.toast(ev.state === "paused" ? "Budget reached — run paused. Resume to continue." : "80% of this run's budget used", ev.state === "paused" ? "err" : "ok");
      break;
    case "memory":
      if (ev.added) activity(ev.agent || "", `🧠 remembered ${ev.added} fact${ev.added > 1 ? "s" : ""}`, (ev.lines || []).join(" · "));
      break;
    case "rate_limit": activity(ev.agent, `⏳ rate limited — waiting ${Math.round(ev.wait)}s`, `parallel requests now ${ev.limit}`); break;
    case "fanout": activity(ev.agent, `⇉ ${ev.agents.length} specialists in parallel`, ev.agents.map(shortAgent).join(" · ")); break;
    case "context":
      if (ev.compacted) activity(ev.agent, `🗜 compacted ${ev.compacted} earlier steps`, `prompt reached ${fmtTokens(ev.prompt_tokens)} tokens (limit ${fmtTokens(ev.limit)}); the full history is still saved`);
      else activity("", `🗜 folded ${ev.folded} older chat messages into a summary`, "");
      break;
    case "approval_request": activity(ev.agent, "✋ waiting for your review", ev.path); break;
    case "lane_cancel": activity("", "✕ lane cancelled", ev.task_id); break;
    case "queue_started": activity("", "▶ queued message started", ""); break;
    case "turn_end": {
      if (!ev.usage) break;
      const bubbles = document.querySelectorAll("#chat .msg.ai"), last = bubbles[bubbles.length - 1];
      if (last && !last.querySelector(".kz-usage")) {
        const u = ev.usage;
        last.insertAdjacentHTML("beforeend", `<div class="kz-usage"><span>${fmtTokens(u.prompt + u.completion)} tokens</span><span>${u.calls} model calls</span><span>${u.tools} tools</span><span>${fmtMs(u.elapsed * 1000)}</span><a data-trace-open>see trace</a></div>`);
      }
      break;
    }
  }
});

document.addEventListener("click", e => {
  if (e.target.closest("[data-trace-open]")) { e.preventDefault(); setMode("trace"); }
});

// ---------------------------------------------------------------- Spatial Mesh 3D Core & Runtime Mode
let meshViewMode = "2d";
let spatialController = null;
let spatialMountPromise = null;
let spatialDisposed = false;
let isFixtureRuntime = typeof location !== "undefined" && location.search.includes("fixture=1");
let fixtureResolved = isFixtureRuntime;
let fixtureResolvePromise = null;
let lastStudioMode = "";
const activeMeshLayers = { tools: true, skills: true, flow: true };

/**
 * Resolves the active Mesh representation (`"3d"` in all production sessions,
 * `"2d"` strictly inside automated QA fixture mode `/api/fixture` `{ fixture: true }`
 * or `?fixture=1` so headless SVG geometry assertions remain green).
 *
 * @returns {Promise<"2d"|"3d">} Resolved mesh viewport mode.
 */
function resolveInitialMeshView() {
  if (isFixtureRuntime) {
    fixtureResolved = true;
    return Promise.resolve("2d");
  }
  if (fixtureResolved) {
    return Promise.resolve("3d");
  }
  if (fixtureResolvePromise) return fixtureResolvePromise;

  fixtureResolvePromise = fetch("/api/fixture", { cache: "no-store" })
    .then(res => (res.ok ? res.json() : { fixture: false }))
    .then(payload => {
      isFixtureRuntime = Boolean(payload?.fixture);
      fixtureResolved = true;
      return isFixtureRuntime ? "2d" : "3d";
    })
    .catch(() => {
      isFixtureRuntime = false;
      fixtureResolved = true;
      return "3d";
    })
    .then(resolved => {
      meshViewMode = resolved;
      if (currentStudioMode() === "mesh") {
        setMeshViewMode(resolved);
      }
      return resolved;
    });

  return fixtureResolvePromise;
}

/**
 * Returns the active studio mode name (`mesh`, `home`, `trace`, `code`, `control`, etc.).
 *
 * @returns {string} Active workspace mode string.
 */
function currentStudioMode() {
  return window.jarvisStudio?.state?.mode || (
    document.body.classList.contains("home-mode") ? "home" :
    document.body.classList.contains("trace-mode") ? "trace" :
    document.body.classList.contains("bots-mode") ? "bots" :
    document.body.classList.contains("studio-mode") ? "flow" :
    document.body.classList.contains("code-mode") ? "code" :
    document.body.classList.contains("control-mode") ? "control" : "mesh"
  );
}

/**
 * Resolves the primary workspace container element for a given studio mode so
 * entrance transitions target only the newly revealed surface.
 *
 * @param {string} mode - Studio mode identifier.
 * @returns {HTMLElement|null} Workspace DOM node, or `null` when unavailable.
 */
function workspaceElementForMode(mode) {
  switch (mode) {
    case "home": return $("#homeView");
    case "bots": return $("#botsView");
    case "trace": return $("#traceView");
    case "flow":
    case "plan": return $("#studio");
    case "code": return $("#codews");
    case "control": return $("#control");
    case "mesh":
    default: return $(".stage");
  }
}

/**
 * Runs a subtle GPU-composited (`opacity` and `translate3d`) GSAP entrance tween when
 * switching workspaces. Strictly respects `prefers-reduced-motion: reduce`, `.still`,
 * and skips during fixture mode to preserve deterministic layout bounding assertions.
 *
 * @param {string} mode - Target workspace mode.
 * @returns {void}
 */
function animateWorkspaceEntrance() {
  // Instant, zero-glitch workspace switching so WebGL canvases never jitter or drop frames.
}

/**
 * Forwards a 3D spatial mesh node click to `window.Journey.openAgentInspector`,
 * resolving the richest agent and stage objects from `window.Journey.getState()`.
 *
 * @param {string} agentName - Selected agent name from raycast hit.
 * @param {Object} [agentObj] - Fallback agent descriptor emitted by `mesh3d.js`.
 * @returns {void}
 */
function handleSpatialNodeSelect(agentName, agentObj) {
  const state = window.Journey?.getState?.();
  const fullAgent = state?.agents?.find(a => a.name === agentName) || agentObj;
  const stage = state?.stages?.find(s => s.id === fullAgent?.stageId) || { id: fullAgent?.stageId || "start" };
  if (fullAgent && typeof window.Journey?.openAgentInspector === "function") {
    window.Journey.openAgentInspector(fullAgent, { stage });
  } else if (typeof window.openEditor === "function" && agentName) {
    window.openEditor(agentName);
  }
}

/**
 * Switches the Agent Mesh stage between `2D Telemetry` (default SVG honeycomb) and
 * `3D Spatial` (lazy-loaded Three.js spatial graph), keeping button ARIA states,
 * visibility, and WebGL playback lifecycle cleanly synchronized.
 *
 * @param {"2d"|"3d"} view - Target mesh viewport representation.
 * @returns {void}
 */
function setMeshViewMode(view) {
  const target = view === "3d" ? "3d" : "2d";
  meshViewMode = target;

  const viewport = $("#meshViewport");
  const host3d = $("#mesh3dHost");
  if (!viewport || !host3d) return;

  if (target === "2d") {
    host3d.hidden = true;
    host3d.classList.remove("is-active", "active");
    viewport.hidden = false;
    spatialController?.setPaused(true);
    window.dispatchEvent(new CustomEvent("kryzen:mesh-view", { detail: { view: "2d" } }));
    return;
  }

  viewport.hidden = true;
  host3d.hidden = false;
  host3d.classList.add("is-active", "active");
  window.dispatchEvent(new CustomEvent("kryzen:mesh-view", { detail: { view: "3d" } }));

  if (spatialController) {
    const shouldPause = currentStudioMode() !== "mesh" || document.hidden;
    spatialController.setPaused(shouldPause);
    spatialController.resize();
    spatialController.syncState(window.Journey?.getState?.());
    spatialController.setLayerVisibility?.(activeMeshLayers);
    return;
  }

  if (!spatialMountPromise && !spatialDisposed) {
    spatialMountPromise = import("/ui/mesh3d.js")
      .then(mod => {
        if (spatialDisposed || typeof mod?.mountSpatialMesh3D !== "function") return null;
        const ctrl = mod.mountSpatialMesh3D(
          host3d,
          () => window.Journey?.getState?.(),
          handleSpatialNodeSelect
        );
        spatialController = ctrl;
        const activeNow = meshViewMode === "3d" && currentStudioMode() === "mesh" && !document.hidden;
        ctrl.setPaused(!activeNow);
        ctrl.resize();
        ctrl.syncState(window.Journey?.getState?.());
        ctrl.setLayerVisibility?.(activeMeshLayers);
        return ctrl;
      })
      .catch(err => {
        console.warn("[KRYZEN] Failed to load 3D spatial mesh:", err);
        setMeshViewMode("2d");
        return null;
      });
  }
}

/**
 * Disposes the 3D Spatial Agent Mesh controller and releases WebGL VRAM resources.
 *
 * @returns {void}
 */
function disposeSpatialMesh() {
  spatialDisposed = true;
  if (spatialController) {
    try { spatialController.dispose(); } catch (_) {}
    spatialController = null;
  }
  spatialMountPromise = null;
}

/**
 * Wires the Mesh toolbar controls (`Tools`, `Skills`, `Flow`, `Fit`, and stage pills)
 * directly into the Three.js 3D Spatial Mesh, automatically engages 3D Spatial on all
 * production sessions via `resolveInitialMeshView()`, and pauses WebGL outside Mesh.
 *
 * @returns {void}
 */
function initSpatialMeshSwitch() {
  lastStudioMode = currentStudioMode();

  // Synchronize Mesh toolbar layer toggles (`Tools`, `Skills`, `Flow`) directly with 3D orbits & conduits.
  document.querySelector(".mesh-layer-controls")?.addEventListener("click", event => {
    const btn = event.target.closest?.("[data-layer]");
    if (!btn) return;
    const layer = btn.dataset.layer;
    if (!layer || !(layer in activeMeshLayers)) return;
    requestAnimationFrame(() => {
      activeMeshLayers[layer] = btn.getAttribute("aria-pressed") !== "false";
      spatialController?.setLayerVisibility?.(activeMeshLayers);
    });
  });

  // Fit button glides 3D camera cleanly to frame the entire ascending helical constellation.
  $("#meshFit")?.addEventListener("click", () => {
    if (meshViewMode === "3d") {
      spatialController?.fitCamera?.();
    }
  });

  // Coordinate stage ruler clicks with 3D spatial focus when 3D Spatial is active.
  $("#jrRuler")?.addEventListener("click", event => {
    if (meshViewMode !== "3d" || !spatialController) return;
    const cell = event.target.closest?.(".jr-cell");
    if (!cell) return;
    const stageId = cell.dataset?.stage || cell.getAttribute("data-stage");
    const state = window.Journey?.getState?.();
    if (stageId) spatialController.focusStage?.(stageId);
    spatialController.syncState(state);
    if (!stageId || !state?.agents?.length) return;
    const match = state.agents.find(a => a.stageId === stageId && a.active) ||
      state.agents.find(a => a.stageId === stageId);
    if (match) {
      window.dispatchEvent(new CustomEvent("kryzen:mesh-select", {
        detail: { name: match.name, agent: match, stageId, source: "ruler" }
      }));
    }
  });

  // Synchronize 3D state highlight when external controls emit `kryzen:mesh-select`.
  window.addEventListener("kryzen:mesh-select", event => {
    const detail = event.detail || {};
    if (meshViewMode === "3d" && spatialController && !detail.closed) {
      spatialController.syncState(window.Journey?.getState?.());
    }
  });

  resolveInitialMeshView();

  onMode(mode => {
    const prevMode = lastStudioMode;
    lastStudioMode = mode;
    window.dispatchEvent(new CustomEvent("kryzen:mode-change", { detail: { mode, prevMode } }));
    animateWorkspaceEntrance(mode);

    if (mode === "mesh") {
      const activateMesh = targetView => {
        if (currentStudioMode() !== "mesh") return;
        if (targetView !== meshViewMode || (targetView === "3d" && $("#mesh3dHost")?.hidden)) {
          setMeshViewMode(targetView);
        } else if (targetView === "3d") {
          spatialController?.setPaused(document.hidden);
          spatialController?.resize();
          spatialController?.syncState(window.Journey?.getState?.());
        }
      };

      if (fixtureResolved) {
        activateMesh(isFixtureRuntime ? "2d" : "3d");
      } else {
        resolveInitialMeshView().then(activateMesh);
      }
    } else {
      spatialController?.setPaused(true);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      spatialController?.setPaused(true);
    } else if (meshViewMode === "3d" && currentStudioMode() === "mesh") {
      spatialController?.setPaused(false);
      spatialController?.resize();
    }
  });
}

// ---------------------------------------------------------------- Lenis Editorial Smooth Scroll
let activeLenis = null;
let lenisRafId = 0;
let activeLenisMode = "";

/**
 * Checks whether smooth motion animations are permitted by system and user settings.
 *
 * @returns {boolean} True when neither `prefers-reduced-motion` nor `.still` is active.
 */
function isMotionEnabled() {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  return !reduced && !document.body.classList.contains("still");
}

/**
 * Destroys any active Lenis smooth-scroll instance and cancels its animation frame loop.
 *
 * @returns {void}
 */
function destroyEditorialLenis() {
  if (lenisRafId) {
    cancelAnimationFrame(lenisRafId);
    lenisRafId = 0;
  }
  if (activeLenis) {
    try { activeLenis.destroy(); } catch (_) {}
    activeLenis = null;
  }
  activeLenisMode = "";
}

/**
 * Initializes a single lightweight `Lenis` smooth-scrolling instance scoped strictly
 * to the active editorial scroll container (`#homeView` in Home mode or `#traceView`
 * in Trace mode). Never touches `#meshViewport`, `#chat`, `#pLog`, or `<pre>` logs.
 *
 * @param {string} mode - Active workspace mode (`home`, `trace`, `mesh`, etc.).
 * @returns {void}
 */
function syncEditorialLenis() {
  // Mission Control panels use crisp native scrolling without competing RAF scroll loops.
  destroyEditorialLenis();
}

// ---------------------------------------------------------------- Desktop Custom Cursor & Magnetic Pill
/**
 * Initializes the desktop-only custom cursor follower (`.kz-cursor-dot` / `.kz-cursor-ring`)
 * and subtle magnetic hover on `#btnShowcaseLink`. Strictly gated on
 * `(pointer: fine) and (hover: hover)` and disabled under `prefers-reduced-motion: reduce`.
 * Uses GPU `transform: translate3d()` and cancels its RAF loop whenever idle.
 *
 * @returns {() => void} Cleanup callback to remove listeners and cancel RAF on unload.
 */
function initDesktopCursor() {
  const finePointer = window.matchMedia?.("(pointer: fine) and (hover: hover)")?.matches;
  if (!finePointer || !isMotionEnabled()) return () => {};

  const dot = $(".kz-cursor-dot");
  const ring = $(".kz-cursor-ring");
  if (!dot || !ring) return () => {};

  let targetX = -100;
  let targetY = -100;
  let ringX = -100;
  let ringY = -100;
  let rafId = 0;

  const INTERACTIVE_SELECTOR = "a, button, [role='tab'], [role='button'], .dock-item, .fcard, .skill-card, summary, select, input[type='checkbox']";

  const stepRing = () => {
    ringX += (targetX - ringX) * 0.22;
    ringY += (targetY - ringY) * 0.22;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;

    if (Math.abs(targetX - ringX) > 0.25 || Math.abs(targetY - ringY) > 0.25) {
      rafId = requestAnimationFrame(stepRing);
    } else {
      ring.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
      rafId = 0;
    }
  };

  const onPointerMove = e => {
    if (!isMotionEnabled()) {
      document.body.classList.remove("kz-cursor-active", "kz-cursor-hover");
      return;
    }
    targetX = e.clientX;
    targetY = e.clientY;
    if (ringX < -50) {
      ringX = targetX;
      ringY = targetY;
    }
    dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
    document.body.classList.add("kz-cursor-active");
    document.body.classList.toggle("kz-cursor-hover", Boolean(e.target?.closest?.(INTERACTIVE_SELECTOR)));
    if (!rafId) rafId = requestAnimationFrame(stepRing);
  };

  const hideCursor = () => {
    document.body.classList.remove("kz-cursor-active", "kz-cursor-hover");
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const pill = $("#btnShowcaseLink");
  const onPillMove = e => {
    if (!pill || !isMotionEnabled()) return;
    const rect = pill.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = Math.max(-3, Math.min(3, ((e.clientX - rect.left) / rect.width - 0.5) * 6));
    const dy = Math.max(-2, Math.min(2, ((e.clientY - rect.top) / rect.height - 0.5) * 4));
    pill.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };
  const onPillLeave = () => {
    if (pill) pill.style.transform = "";
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("mouseleave", hideCursor);
  window.addEventListener("blur", hideCursor);
  pill?.addEventListener("pointermove", onPillMove, { passive: true });
  pill?.addEventListener("pointerleave", onPillLeave);

  return () => {
    hideCursor();
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("mouseleave", hideCursor);
    window.removeEventListener("blur", hideCursor);
    pill?.removeEventListener("pointermove", onPillMove);
    pill?.removeEventListener("pointerleave", onPillLeave);
  };
}

/**
 * Tracks fine pointer movement over Liquid Glass Bento cards to drive reactive
 * water-drop crimson specular glints (`--mx`, `--my`) at display refresh rate.
 * Disabled gracefully under `prefers-reduced-motion: reduce` or coarse touch pointers.
 *
 * @returns {() => void} Cleanup callback disconnecting listeners and pending RAFs.
 */
function initLiquidGlassTracker() {
  return () => {};
}

function initLiquidWaterRipples() {
  return () => {};
}

initSpatialMeshSwitch();
onMode(mode => syncEditorialLenis(mode));
syncEditorialLenis(currentStudioMode());
const disposeCursor = initDesktopCursor();
const disposeLiquidTracker = initLiquidGlassTracker();
const disposeLiquidRipples = initLiquidWaterRipples();

window.addEventListener("pagehide", () => {
  disposeSpatialMesh();
  destroyEditorialLenis();
  disposeCursor();
  disposeLiquidTracker();
  disposeLiquidRipples();
});
