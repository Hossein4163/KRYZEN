// Autonomous Bots (Rakazo persistent teammates) workspace view.
import {$, esc, api, toast, onMode, activeMode, currentProject} from "./core.js";

const root = () => $("#botsView");
let bots = [];
let selectedId = localStorage.getItem("kryzen.selectedBot") || "devpilot-orchestrator";
let currentTab = localStorage.getItem("kryzen.botTab") || "chat";
let filter = "all";
let botLogs = {};
let computerStatusByBot = {};
let routineComposerOpen = false;
let isExecuting = false;
const activePolls = new Map();

const OBSIDIAN_CARD = "#0c0c10";
const OBSIDIAN_SURFACE = "#121216";
const OBSIDIAN_WELL = "#08080b";
const CRIMSON = "#e60000";
const CRIMSON_BRIGHT = "#ff2a2a";
const CRIMSON_TEXT = "#ff4d4d";
const CRIMSON_BORDER = "rgba(255,42,42,0.22)";
const CRIMSON_SOFT = "rgba(230,0,0,0.14)";

/**
 * Stops and removes a single active job polling timer.
 * @param {string} jobId - Background job identifier.
 * @returns {void}
 */
function stopJobPoll(jobId) {
  const entry = activePolls.get(jobId);
  if (!entry) return;
  clearTimeout(entry.timerId);
  activePolls.delete(jobId);
}

/**
 * Stops all active job polling timers belonging to a specific bot.
 * @param {string} botId - Bot slug identifier.
 * @returns {void}
 */
function stopBotPolls(botId) {
  for (const [jobId, entry] of activePolls.entries()) {
    if (entry.botId === botId) {
      clearTimeout(entry.timerId);
      activePolls.delete(jobId);
    }
  }
}

/**
 * Stops every active job polling timer across all bots (used on view leave or teardown).
 * @returns {void}
 */
function stopAllPolls() {
  for (const entry of activePolls.values()) {
    clearTimeout(entry.timerId);
  }
  activePolls.clear();
}

/**
 * Renders the HTML markup for a bot's execution log entries.
 * @param {string} botName - Human-readable name of the bot.
 * @param {Array<Object>} history - Array of log item descriptors (`prompt`, `status`, `output`, `ts`, `jobId`).
 * @returns {string} HTML string for `#botLogsList`.
 */
function renderLogsHtml(botName, history) {
  if (!history.length) {
    return `
      <div style="color:var(--muted);text-align:center;padding:40px 0;">
        Ready to execute. Enter a prompt below or pick a suggested action to dispatch ${esc(botName)} through Antigravity CLI (agy).
      </div>`;
  }
  return history.map(item => `
    <div style="margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--rule-soft);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--soft);margin-bottom:4px;">
        <span><strong style="color:var(--color-text);">Task:</strong> ${esc(item.prompt)}</span>
        <span style="font-size:11px;display:inline-flex;align-items:center;gap:8px;flex:none;">
          ${item.jobId ? `<span style="padding:1px 6px;border-radius:4px;background:${CRIMSON_SOFT};color:${CRIMSON_TEXT};border:1px solid ${CRIMSON_BORDER};">${esc(item.status || "running")}</span>` : ""}
          <span>${new Date(item.ts).toLocaleTimeString()}</span>
        </span>
      </div>
      <div style="color:var(--color-text);white-space:pre-wrap;background:${OBSIDIAN_CARD};padding:8px 10px;border-radius:6px;border:1px solid ${CRIMSON_BORDER};font-family:var(--mono);font-size:12px;">
        ${esc(item.output || item.status || "Executing...")}
      </div>
    </div>
  `).join("");
}

/**
 * Starts non-overlapping polling for a running job via `/api/jobs/get?id=...` (falling back to `/api/code/job`) and cleans up automatically.
 * @param {string} botId - Owning bot identifier.
 * @param {string} jobId - Job identifier returned by `/api/bots/run` or `/api/bots/routine/run`.
 * @returns {void}
 */
function startJobPoll(botId, jobId) {
  if (!jobId || activePolls.has(jobId)) return;

  const tick = async () => {
    if (activeMode() !== "bots" || selectedId !== botId) {
      stopJobPoll(jobId);
      return;
    }
    try {
      let res = await api(`/api/jobs/get?id=${encodeURIComponent(jobId)}&tail=12000`);
      if (res?.error === "not found") {
        res = await api(`/api/code/job?id=${encodeURIComponent(jobId)}&tail=12000`);
      }
      if (activeMode() !== "bots" || selectedId !== botId) {
        stopJobPoll(jobId);
        return;
      }
      const logs = botLogs[botId] || [];
      const item = logs.find(entry => entry.jobId === jobId);
      if (item && res && !res.error) {
        const running = res.running === true || res.status === "running";
        const text = res.output ?? res.tail ?? res.stdout ?? item.output;
        item.status = running
          ? `Running (${jobId})`
          : (res.exit_code === 0 ? `Completed (${jobId})` : `Exited ${res.exit_code ?? res.status ?? ""} (${jobId})`.trim());
        if (text) item.output = String(text);

        const logsEl = $("#botLogsList");
        const bot = bots.find(b => b.id === botId);
        if (logsEl && bot) {
          logsEl.innerHTML = renderLogsHtml(bot.name, logs);
        }
        if (!running) {
          stopJobPoll(jobId);
          await refresh(true);
          return;
        }
      } else if (res?.error) {
        stopJobPoll(jobId);
        return;
      }
    } catch (_) {
      // Keep polling on transient read failure unless view/bot changed.
    }
    if (activePolls.has(jobId)) {
      const timerId = setTimeout(tick, 2000);
      activePolls.set(jobId, {botId, timerId});
    }
  };

  const timerId = setTimeout(tick, 1200);
  activePolls.set(jobId, {botId, timerId});
}

/**
 * Fetches live sandbox and browser status for a bot from `/api/bots/computer` and updates the UI.
 * @param {string} botId - Bot identifier to inspect.
 * @param {boolean} [silent=false] - Suppress success toast when auto-loading tab.
 * @returns {Promise<void>}
 */
async function fetchComputerStatus(botId, silent = false) {
  if (!botId) return;
  const slug = currentProject() || "";
  try {
    const res = await api(`/api/bots/computer?id=${encodeURIComponent(botId)}&slug=${encodeURIComponent(slug)}`);
    if (res && res.ok) {
      computerStatusByBot[botId] = {
        ...res,
        checkedAt: Date.now(),
      };
      if (!silent) toast("Sandbox telemetry refreshed", "ok");
      if (activeMode() === "bots" && selectedId === botId && currentTab === "computer") {
        shell();
      }
    } else if (!silent) {
      toast(res?.error || "Failed to inspect sandbox", "err");
    }
  } catch (err) {
    if (!silent) toast(err?.message || "Sandbox inspection failed", "err");
  }
}

/**
 * Renders the complete Bots workspace shell into `#botsView` and attaches DOM event listeners.
 * @returns {void}
 */
function shell() {
  if (activeMode() !== "bots") return;
  const el = root();
  if (!el) return;

  const filteredBots = bots.filter(b => {
    if (filter === "active") return b.status === "running" || b.active_jobs_count > 0;
    if (filter === "routines") return (b.routines || []).length > 0;
    if (filter === "custom") return !b.is_default;
    return true;
  });

  const selectedBot = bots.find(b => b.id === selectedId) || bots[0];
  if (selectedBot && selectedBot.id !== selectedId) {
    stopBotPolls(selectedId);
    selectedId = selectedBot.id;
  }

  el.innerHTML = `
    <div class="kz-pad" style="max-width:1400px;margin-inline:auto;padding-bottom:50px;">
      <header class="workspace-heading" style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;">
        <div>
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:${CRIMSON_TEXT};text-transform:uppercase;margin-bottom:4px;">
            Rakazo Autonomous Mesh · Antigravity CLI (agy)
          </div>
          <h1 style="font-size:22px;font-weight:700;margin:0;color:var(--color-text);">Autonomous Teammates</h1>
          <p style="margin:4px 0 0;font-size:13px;color:var(--muted);">
            Persistent AI bots with durable identities, memory, computer sandboxes, routines, and agy CLI engine.
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" class="btn" id="newBotBtn" style="background:${CRIMSON};color:#f5f2f2;border:1px solid ${CRIMSON_BRIGHT};font-weight:600;">
            <i class="icon-plus" aria-hidden="true"></i><span>New Teammate</span>
          </button>
          <button type="button" class="btn" id="refreshBotsBtn" title="Refresh Teammates" style="background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};">
            <i class="icon-refresh-cw" aria-hidden="true"></i>
          </button>
        </div>
      </header>

      <!-- Filter Bar -->
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;margin-bottom:20px;border-bottom:1px solid var(--rule-soft);padding-bottom:12px;flex-wrap:wrap;gap:12px;">
        <div class="kz-tabs" role="tablist" style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn ${filter === 'all' ? 'primary on' : ''}" data-filter="all">All Teammates (${bots.length})</button>
          <button class="btn ${filter === 'active' ? 'primary on' : ''}" data-filter="active">Active (${bots.filter(b => b.status === 'running' || b.active_jobs_count > 0).length})</button>
          <button class="btn ${filter === 'routines' ? 'primary on' : ''}" data-filter="routines">With Routines (${bots.filter(b => (b.routines || []).length > 0).length})</button>
          <button class="btn ${filter === 'custom' ? 'primary on' : ''}" data-filter="custom">Custom (${bots.filter(b => !b.is_default).length})</button>
        </div>
        <div style="font-size:12px;color:var(--soft);">
          Engine: <span style="color:${CRIMSON_TEXT};font-family:var(--mono);">agy (Antigravity CLI)</span>
        </div>
      </div>

      <!-- Main Two-Column Layout -->
      <div style="display:grid;grid-template-columns:minmax(280px, 360px) minmax(0, 1fr);gap:24px;align-items:start;">
        <!-- Left Column: Teammates Cards -->
        <div style="display:flex;flex-direction:column;gap:12px;" id="botCardsContainer">
          ${filteredBots.map(b => renderBotCard(b, b.id === selectedId)).join("")}
          ${filteredBots.length === 0 ? `<div style="padding:30px;text-align:center;color:var(--muted);background:${OBSIDIAN_CARD};border:1px dashed ${CRIMSON_BORDER};border-radius:8px;">No teammates matching filter.</div>` : ""}
        </div>

        <!-- Right Column: Selected Bot Detail & Workstation -->
        <div id="botDetailWorkspace">
          ${selectedBot ? renderBotWorkspace(selectedBot) : `<div style="padding:40px;text-align:center;color:var(--muted);">Select a teammate on the left.</div>`}
        </div>
      </div>
    </div>

    <!-- Create/Edit Bot Modal Dialog -->
    <dialog id="botModal" class="cw-quick-dialog" style="max-width:580px;width:min(580px,92vw);padding:24px;background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};border-radius:8px;color:var(--color-text);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:10px;border-bottom:1px solid ${CRIMSON_BORDER};">
        <h3 id="modalTitle" style="margin:0;font-size:17px;font-weight:700;">Create Autonomous Teammate</h3>
        <button type="button" class="btn" id="closeBotModalBtn"><i class="icon-x" aria-hidden="true"></i></button>
      </div>
      <form id="botForm" style="display:flex;flex-direction:column;gap:14px;">
        <input type="hidden" id="formBotId" value="">
        <div>
          <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">Bot ID (slug)</label>
          <input type="text" id="formId" required placeholder="e.g. backend-reviewer" style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-family:var(--mono);font-size:13px;">
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div>
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">Name</label>
            <input type="text" id="formName" required placeholder="e.g. Backend Reviewer" style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;">
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">Role</label>
            <input type="text" id="formRole" required placeholder="e.g. Security & API Auditor" style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;">
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div>
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">Model</label>
            <select id="formModel" style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;">
              <option value="agy/gemini-4-hydrogen-medium">agy/gemini-4-hydrogen-medium (Recommended)</option>
              <option value="agy/gemini-4-hydrogen-high">agy/gemini-4-hydrogen-high</option>
              <option value="agy/gemini-4-hydrogen-low">agy/gemini-4-hydrogen-low</option>
              <option value="agy/gemini-3.8-flash-high">agy/gemini-3.8-flash-high</option>
              <option value="agy/auto">agy/auto</option>
              <option value="ollama/qwen2.5-coder">ollama/qwen2.5-coder (Local)</option>
              <option value="openai/gpt-4o">openai/gpt-4o</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">Obsidian Accent</label>
            <select id="formColor" style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;">
              <option value="red">Crimson Red</option>
              <option value="orange">Ember</option>
              <option value="yellow">Amber</option>
              <option value="gray">Obsidian Ash</option>
            </select>
          </div>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">Description</label>
          <input type="text" id="formDesc" placeholder="Brief summary of duties" style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;">
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:var(--soft);">System Prompt & Instructions</label>
          <textarea id="formInstructions" rows="4" placeholder="Specific persona, coding constraints, and rules for this teammate..." style="width:100%;padding:8px 10px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-family:var(--sans);font-size:13px;resize:vertical;"></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px;">
          <button type="button" class="btn" id="cancelBotModalBtn">Cancel</button>
          <button type="submit" class="btn primary" id="saveBotModalBtn" style="background:${CRIMSON};color:#f5f2f2;border-color:${CRIMSON_BRIGHT};">Save Teammate</button>
        </div>
      </form>
    </dialog>
  `;

  attachEvents();
}

/**
 * Renders a single teammate card in Obsidian Crimson styling.
 * @param {Object} bot - Bot record.
 * @param {boolean} isSelected - Whether this card is currently selected.
 * @returns {string} HTML markup for the bot card.
 */
function renderBotCard(bot, isSelected) {
  const accentMap = {
    red: CRIMSON_BRIGHT,
    orange: "#ff6b35",
    yellow: "#ff9e44",
    gray: "#a69fa3",
  };
  const accent = accentMap[bot.color] || CRIMSON_BRIGHT;
  const isRunning = bot.status === "running" || bot.active_jobs_count > 0;

  return `
    <div class="bot-card ${isSelected ? 'selected' : ''}" data-bot-id="${esc(bot.id)}" style="
      background: ${isSelected ? OBSIDIAN_SURFACE : OBSIDIAN_CARD};
      border: 1px solid ${isSelected ? CRIMSON_BRIGHT : CRIMSON_BORDER};
      border-radius: 8px;
      padding: 14px 16px;
      cursor: pointer;
      position: relative;
      transition: border-color 0.15s ease, background 0.15s ease;
      box-shadow: ${isSelected ? '0 0 18px rgba(230,0,0,0.16)' : 'none'};
    ">
      <div style="display:flex;align-items:flex-start;gap:12px;">
        <div style="
          width:36px;height:36px;border-radius:6px;
          display:grid;place-items:center;flex-shrink:0;
          background:${CRIMSON_SOFT};color:${accent};
          border:1px solid ${CRIMSON_BORDER};font-weight:700;font-size:14px;
        ">
          ${esc(bot.name.substring(0, 2).toUpperCase())}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <strong style="font-size:14px;color:var(--color-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(bot.name)}</strong>
            <span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:${isRunning ? CRIMSON_TEXT : 'var(--muted)'};">
              <span style="width:7px;height:7px;border-radius:50%;background:${isRunning ? CRIMSON_BRIGHT : 'var(--rule)'};${isRunning ? 'box-shadow:0 0 8px #ff2a2a;' : ''}"></span>
              ${isRunning ? 'Working' : 'Idle'}
            </span>
          </div>
          <div style="font-size:12px;color:var(--soft);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${esc(bot.role)}
          </div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap;">
            <span style="font-size:10px;font-family:var(--mono);padding:2px 6px;border-radius:4px;background:${OBSIDIAN_WELL};color:${CRIMSON_TEXT};border:1px solid ${CRIMSON_BORDER};">
              ${esc((bot.model || "").replace(/^agy\//, ''))}
            </span>
            ${(bot.routines || []).length > 0 ? `
              <span style="font-size:10px;padding:2px 6px;border-radius:4px;background:${CRIMSON_SOFT};color:var(--color-text);border:1px solid ${CRIMSON_BORDER};">
                ${bot.routines.length} routine${bot.routines.length > 1 ? 's' : ''}
              </span>
            ` : ''}
            <span style="font-size:10px;padding:2px 6px;border-radius:4px;background:${OBSIDIAN_WELL};color:var(--muted);border:1px solid var(--rule-soft);">
              ${esc(bot.memory_scope)}
            </span>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Renders the selected bot's workstation panel, header controls, and active sub-tab.
 * @param {Object} bot - Selected bot record.
 * @returns {string} HTML markup for `#botDetailWorkspace`.
 */
function renderBotWorkspace(bot) {
  const history = botLogs[bot.id] || [];

  return `
    <div style="background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};border-radius:8px;overflow:hidden;">
      <!-- Workspace Top Bar -->
      <div style="padding:18px 24px;border-bottom:1px solid var(--rule-soft);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">
        <div style="display:flex;align-items:center;gap:14px;">
          <div style="
            width:42px;height:42px;border-radius:6px;
            display:grid;place-items:center;
            background:${CRIMSON_SOFT};color:${CRIMSON_TEXT};
            border:1px solid ${CRIMSON_BORDER};font-weight:700;font-size:15px;
          ">
            ${esc(bot.name.substring(0, 2).toUpperCase())}
          </div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h2 style="margin:0;font-size:18px;font-weight:700;color:var(--color-text);">${esc(bot.name)}</h2>
              <span style="font-size:11px;font-family:var(--mono);padding:2px 6px;border-radius:4px;background:${CRIMSON_SOFT};color:${CRIMSON_TEXT};border:1px solid ${CRIMSON_BORDER};">
                ${esc(bot.model)}
              </span>
            </div>
            <div style="font-size:13px;color:var(--soft);margin-top:2px;">${esc(bot.role)}</div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" class="btn" id="editBotBtn" data-bot-id="${esc(bot.id)}" style="background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};">
            <i class="icon-pencil" aria-hidden="true"></i><span>Edit</span>
          </button>
          ${!bot.is_default ? `
            <button type="button" class="btn stop" id="deleteBotBtn" data-bot-id="${esc(bot.id)}" style="background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};color:${CRIMSON_TEXT};">
              <i class="icon-x" aria-hidden="true"></i><span>Delete</span>
            </button>
          ` : `
            <span style="font-size:11px;color:var(--muted);border:1px solid ${CRIMSON_BORDER};background:${OBSIDIAN_WELL};padding:4px 8px;border-radius:4px;">Default Specialist</span>
          `}
        </div>
      </div>

      <!-- Workspace Sub-tabs -->
      <div style="display:flex;gap:4px;padding:0 24px;border-bottom:1px solid var(--rule-soft);background:${OBSIDIAN_WELL};overflow-x:auto;">
        <button class="btn ${currentTab === 'chat' ? 'primary on' : ''}" data-tab="chat" style="border-radius:0;border:0;border-bottom:2px solid ${currentTab === 'chat' ? CRIMSON_BRIGHT : 'transparent'};padding:12px 16px;">Console & Prompt</button>
        <button class="btn ${currentTab === 'computer' ? 'primary on' : ''}" data-tab="computer" style="border-radius:0;border:0;border-bottom:2px solid ${currentTab === 'computer' ? CRIMSON_BRIGHT : 'transparent'};padding:12px 16px;">Computer Sandbox</button>
        <button class="btn ${currentTab === 'routines' ? 'primary on' : ''}" data-tab="routines" style="border-radius:0;border:0;border-bottom:2px solid ${currentTab === 'routines' ? CRIMSON_BRIGHT : 'transparent'};padding:12px 16px;">Routines (${(bot.routines || []).length})</button>
        <button class="btn ${currentTab === 'config' ? 'primary on' : ''}" data-tab="config" style="border-radius:0;border:0;border-bottom:2px solid ${currentTab === 'config' ? CRIMSON_BRIGHT : 'transparent'};padding:12px 16px;">Instructions & Persona</button>
      </div>

      <!-- Tab Content Arena -->
      <div style="padding:24px;">
        ${currentTab === 'chat' ? renderChatTab(bot, history) : ''}
        ${currentTab === 'computer' ? renderComputerTab(bot) : ''}
        ${currentTab === 'routines' ? renderRoutinesTab(bot) : ''}
        ${currentTab === 'config' ? renderConfigTab(bot) : ''}
      </div>
    </div>
  `;
}

/**
 * Renders the Console & Prompt tab for dispatching `agy` tasks and viewing live logs.
 * @param {Object} bot - Selected bot record.
 * @param {Array<Object>} history - Execution log entries for the bot.
 * @returns {string} HTML string for the chat/console tab.
 */
function renderChatTab(bot, history) {
  return `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div>
        <div style="font-size:12px;font-weight:600;color:var(--soft);margin-bottom:8px;">Suggested Actions for ${esc(bot.name)}:</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn prompt-starter" data-prompt="Analyze active project state and give your recommendations based on your role.">
            Status Review
          </button>
          <button type="button" class="btn prompt-starter" data-prompt="Verify current project changes, inspect uncommitted git diffs, and report next tasks.">
            Inspect Git & Diff
          </button>
          <button type="button" class="btn prompt-starter" data-prompt="Run Antigravity CLI (agy) in background to implement the next high-priority task.">
            Implement with agy
          </button>
          <button type="button" class="btn prompt-starter" data-prompt="Perform an exhaustive security and boundary audit on current project files.">
            Security Audit
          </button>
        </div>
      </div>

      <div id="botLogsList" style="border:1px solid ${CRIMSON_BORDER};border-radius:8px;background:${OBSIDIAN_WELL};min-height:220px;max-height:440px;overflow-y:auto;padding:14px;font-family:var(--mono);font-size:12px;">
        ${renderLogsHtml(bot.name, history)}
      </div>

      <form id="botPromptForm" style="display:flex;gap:10px;align-items:flex-end;">
        <div style="flex:1;">
          <textarea id="botPromptInput" rows="3" placeholder="Instruct ${esc(bot.name)}... (runs via agy in isolated sandbox)" style="
            width:100%;padding:10px 12px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};
            border-radius:8px;color:var(--color-text);font-family:var(--sans);font-size:13px;resize:vertical;
          "></textarea>
        </div>
        <button type="submit" class="btn primary" id="sendBotPromptBtn" ${isExecuting ? 'disabled' : ''} style="min-height:44px;padding:0 20px;font-weight:600;background:${CRIMSON};color:#f5f2f2;border-color:${CRIMSON_BRIGHT};">
          <i class="icon-sparkles" aria-hidden="true"></i><span>${isExecuting ? 'Running...' : 'Run with agy'}</span>
        </button>
      </form>
    </div>
  `;
}

/**
 * Renders the Computer Sandbox tab with live status, path, browser engine, memory scope, and recent jobs.
 * @param {Object} bot - Selected bot record.
 * @returns {string} HTML string for the computer sandbox tab.
 */
function renderComputerTab(bot) {
  const status = computerStatusByBot[bot.id];
  const isRunning = bot.status === "running" || bot.active_jobs_count > 0;
  const sandboxType = status?.sandbox_type || bot.sandbox_type || "bubblewrap";
  const cwd = status?.cwd || "~/Projects/devpilot/";
  const browser = status?.browser || {};
  const browserReady = Boolean(browser.available);
  const browserLabel = browserReady
    ? `${browser.engine || "Chromium"} (Online)`
    : (browser.status || "Standby / Isolated");
  const recentJobs = Array.isArray(status?.recent_jobs) ? status.recent_jobs : [];

  return `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:12px 14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span id="botSandboxStatusPill" style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;background:${CRIMSON_SOFT};color:${CRIMSON_TEXT};border:1px solid ${CRIMSON_BORDER};">
            <span style="width:7px;height:7px;border-radius:50%;background:${isRunning ? CRIMSON_BRIGHT : '#e8e4e6'};"></span>
            ${isRunning ? `Active (${bot.active_jobs_count || 1} job)` : (status ? "Sandbox Ready" : "Unverified")}
          </span>
          <span style="font-size:12px;color:var(--muted);">
            ${status?.checkedAt ? `Last checked ${new Date(status.checkedAt).toLocaleTimeString()}` : "Click Refresh to query live bridge telemetry"}
          </span>
        </div>
        <button type="button" class="btn" id="checkComputerStatusBtn" style="background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};">
          <i class="icon-refresh-cw" aria-hidden="true"></i><span>Refresh Sandbox Status</span>
        </button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(210px, 1fr));gap:14px;">
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;">Sandbox Environment</div>
          <strong style="display:block;margin-top:4px;font-size:14px;color:var(--color-text);">${esc(sandboxType)}</strong>
          <span style="font-size:12px;color:var(--soft);">Host filesystem protected</span>
        </div>
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;">Working Directory</div>
          <strong id="botSandboxPath" style="display:block;margin-top:4px;font-size:13px;color:${CRIMSON_TEXT};font-family:var(--mono);word-break:break-all;">${esc(cwd)}</strong>
          <span style="font-size:12px;color:var(--soft);">Isolated workspace root</span>
        </div>
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;">Browser Engine</div>
          <strong id="botBrowserStatus" style="display:block;margin-top:4px;font-size:14px;color:var(--color-text);">${esc(browserLabel)}</strong>
          <span style="font-size:12px;color:var(--soft);">DOM scraping &amp; visual QA</span>
        </div>
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;">Memory Scope</div>
          <strong id="botMemoryScope" style="display:block;margin-top:4px;font-size:14px;color:var(--color-text);text-transform:capitalize;">${esc(bot.memory_scope || "isolated")}</strong>
          <span style="font-size:12px;color:var(--soft);">${bot.memory_scope === "shared" ? "Shared across Space teammates" : "Strictly isolated per bot"}</span>
        </div>
      </div>

      <div style="border:1px solid ${CRIMSON_BORDER};border-radius:8px;padding:16px;background:${OBSIDIAN_WELL};">
        <h4 style="margin:0 0 10px;font-size:14px;color:var(--color-text);">Recent Sandbox Jobs (${recentJobs.length})</h4>
        ${recentJobs.length === 0 ? `
          <div style="font-size:12px;color:var(--muted);">No recent background jobs recorded for ${esc(bot.name)}.</div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${recentJobs.map(j => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;background:${OBSIDIAN_CARD};border:1px solid var(--rule-soft);border-radius:6px;font-size:12px;">
                <div style="min-width:0;">
                  <div style="font-family:var(--mono);color:${CRIMSON_TEXT};">${esc(j.id || "job")}</div>
                  <div style="color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:480px;">${esc(j.cmd || j.prompt || j.agent || "agy task")}</div>
                </div>
                <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:${j.running ? CRIMSON_SOFT : OBSIDIAN_WELL};color:${j.running ? CRIMSON_TEXT : 'var(--muted)'};border:1px solid ${CRIMSON_BORDER};flex:none;">
                  ${j.running ? "Running" : `Done${j.exit_code != null ? ` (${j.exit_code})` : ""}`}
                </span>
              </div>
            `).join("")}
          </div>
        `}
      </div>
    </div>
  `;
}

/**
 * Renders the Routines tab including an inline routine creation drawer/form and Run/Delete actions.
 * @param {Object} bot - Selected bot record.
 * @returns {string} HTML string for the routines tab.
 */
function renderRoutinesTab(bot) {
  const routines = bot.routines || [];
  return `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <h4 style="margin:0;font-size:14px;color:var(--color-text);">Automated Triggers & Routines</h4>
        <button type="button" class="btn" id="addRoutineBtn" style="background:${CRIMSON};color:#f5f2f2;border:1px solid ${CRIMSON_BRIGHT};">
          <i class="icon-plus" aria-hidden="true"></i><span>${routineComposerOpen ? "Close Form" : "Add Routine"}</span>
        </button>
      </div>

      ${routineComposerOpen ? `
        <form id="routineCreateForm" style="padding:16px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div>
              <label style="display:block;font-size:11px;font-weight:600;margin-bottom:4px;color:var(--soft);">Routine Title</label>
              <input type="text" id="routineTitleInput" required placeholder="e.g. Nightly Regression Check" style="width:100%;padding:8px 10px;background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;">
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:600;margin-bottom:4px;color:var(--soft);">Cron / Schedule</label>
              <input type="text" id="routineScheduleInput" required value="0 9 * * 1-5" placeholder="0 9 * * 1-5" style="width:100%;padding:8px 10px;background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-family:var(--mono);font-size:13px;">
            </div>
          </div>
          <div>
            <label style="display:block;font-size:11px;font-weight:600;margin-bottom:4px;color:var(--soft);">Execution Prompt</label>
            <textarea id="routinePromptInput" rows="3" required placeholder="Task prompt executed when this routine runs..." style="width:100%;padding:8px 10px;background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};border-radius:6px;color:var(--color-text);font-size:13px;resize:vertical;"></textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn" id="cancelRoutineBtn">Cancel</button>
            <button type="submit" class="btn primary" style="background:${CRIMSON};color:#f5f2f2;border-color:${CRIMSON_BRIGHT};">Save Routine</button>
          </div>
        </form>
      ` : ""}

      <div style="display:flex;flex-direction:column;gap:10px;">
        ${routines.map(r => `
          <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:14px;color:var(--color-text);">${esc(r.title)}</strong>
                <span style="font-size:11px;font-family:var(--mono);background:${OBSIDIAN_CARD};color:${CRIMSON_TEXT};padding:2px 6px;border-radius:4px;border:1px solid ${CRIMSON_BORDER};">
                  ${esc(r.schedule)}
                </span>
                <span style="font-size:11px;color:${r.active ? CRIMSON_TEXT : 'var(--muted)'};">
                  ${r.active ? '● Active' : '○ Paused'}
                </span>
              </div>
              <div style="font-size:12px;color:var(--soft);margin-top:4px;">${esc(r.prompt)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex:none;">
              <button type="button" class="btn run-routine-btn" data-bot-id="${esc(bot.id)}" data-routine-id="${esc(r.id)}" style="background:${CRIMSON_SOFT};color:${CRIMSON_TEXT};border:1px solid ${CRIMSON_BORDER};">
                <i class="icon-sparkles" aria-hidden="true"></i><span>Run Now</span>
              </button>
              <button type="button" class="btn stop delete-routine-btn" data-bot-id="${esc(bot.id)}" data-routine-id="${esc(r.id)}" title="Delete routine" style="background:${OBSIDIAN_CARD};border:1px solid ${CRIMSON_BORDER};color:${CRIMSON_TEXT};">
                <i class="icon-x" aria-hidden="true"></i><span>Delete</span>
              </button>
            </div>
          </div>
        `).join("")}
        ${routines.length === 0 ? `
          <div style="padding:30px;text-align:center;color:var(--muted);background:${OBSIDIAN_WELL};border:1px dashed ${CRIMSON_BORDER};border-radius:8px;">
            No routines configured for this bot yet. Add a scheduled prompt or event trigger above.
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

/**
 * Renders the Instructions & Persona configuration tab.
 * @param {Object} bot - Selected bot record.
 * @returns {string} HTML string for the config tab.
 */
function renderConfigTab(bot) {
  return `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div>
        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;color:var(--soft);">System Prompt & Persona</label>
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;font-size:13px;line-height:1.6;color:var(--color-text);white-space:pre-wrap;">
          ${esc(bot.instructions)}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;">Memory Boundary</div>
          <strong style="display:block;margin-top:4px;font-size:14px;color:var(--color-text);text-transform:capitalize;">${esc(bot.memory_scope)} Memory</strong>
          <span style="font-size:12px;color:var(--soft);">
            ${bot.memory_scope === 'shared' ? 'Knowledge shared across Space teammates' : 'Strictly isolated to this bot'}
          </span>
        </div>
        <div style="padding:14px;background:${OBSIDIAN_WELL};border:1px solid ${CRIMSON_BORDER};border-radius:8px;">
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;">Reasoning Effort</div>
          <strong style="display:block;margin-top:4px;font-size:14px;color:var(--color-text);text-transform:capitalize;">${esc(bot.thinking_level || 'high')} Thinking</strong>
          <span style="font-size:12px;color:var(--soft);">Deep cognitive trace enabled</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Opens the create/edit modal dialog populated with either empty defaults or an existing bot's fields.
 * @param {(Object|null)} [bot=null] - Existing bot to edit, or null to create a new teammate.
 * @returns {void}
 */
function openBotModal(bot = null) {
  const modal = $("#botModal");
  if (!modal) return;
  const isEdit = Boolean(bot);
  $("#modalTitle").textContent = isEdit ? `Edit ${bot.name}` : "Create Autonomous Teammate";
  $("#formBotId").value = isEdit ? bot.id : "";
  $("#formId").value = isEdit ? bot.id : "";
  $("#formId").disabled = isEdit;
  $("#formName").value = isEdit ? (bot.name || "") : "";
  $("#formRole").value = isEdit ? (bot.role || "") : "";
  const modelSelect = $("#formModel");
  if (isEdit && bot.model && ![...modelSelect.options].some(o => o.value === bot.model)) {
    const opt = document.createElement("option");
    opt.value = bot.model;
    opt.textContent = bot.model;
    modelSelect.prepend(opt);
  }
  modelSelect.value = isEdit ? (bot.model || "agy/gemini-4-hydrogen-medium") : "agy/gemini-4-hydrogen-medium";
  const colorSelect = $("#formColor");
  colorSelect.value = isEdit && [...colorSelect.options].some(o => o.value === bot.color) ? bot.color : "red";
  $("#formDesc").value = isEdit ? (bot.description || "") : "";
  $("#formInstructions").value = isEdit ? (bot.instructions || "") : "";
  modal.showModal();
}

/**
 * Binds all interactive DOM event handlers for the Bots workspace after each render.
 * @returns {void}
 */
function attachEvents() {
  const el = root();
  if (!el) return;

  // Bot card selection
  el.querySelectorAll(".bot-card").forEach(card => {
    card.onclick = () => {
      const nextId = card.dataset.botId;
      if (nextId !== selectedId) {
        stopBotPolls(selectedId);
        routineComposerOpen = false;
      }
      selectedId = nextId;
      localStorage.setItem("kryzen.selectedBot", selectedId);
      shell();
      if (currentTab === "computer" && !computerStatusByBot[selectedId]) {
        fetchComputerStatus(selectedId, true);
      }
    };
  });

  // Filter tabs
  el.querySelectorAll("[data-filter]").forEach(btn => {
    btn.onclick = () => {
      filter = btn.dataset.filter;
      shell();
    };
  });

  // Sub-tabs
  el.querySelectorAll("[data-tab]").forEach(btn => {
    btn.onclick = () => {
      currentTab = btn.dataset.tab;
      routineComposerOpen = false;
      localStorage.setItem("kryzen.botTab", currentTab);
      shell();
      if (currentTab === "computer" && selectedId && !computerStatusByBot[selectedId]) {
        fetchComputerStatus(selectedId, true);
      }
    };
  });

  // Prompt starters
  el.querySelectorAll(".prompt-starter").forEach(btn => {
    btn.onclick = () => {
      const input = $("#botPromptInput");
      if (input) {
        input.value = btn.dataset.prompt;
        input.focus();
      }
    };
  });

  // Send prompt
  const form = $("#botPromptForm");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const input = $("#botPromptInput");
      const prompt = input?.value?.trim();
      if (!prompt || !selectedId) return;

      isExecuting = true;
      const targetBotId = selectedId;
      if (!botLogs[targetBotId]) botLogs[targetBotId] = [];
      const logEntry = {
        prompt,
        status: "Dispatched to Antigravity CLI (agy)...",
        output: "Initializing execution in Bubblewrap sandbox...",
        ts: Date.now(),
        jobId: null,
      };
      botLogs[targetBotId].unshift(logEntry);
      shell();

      try {
        const res = await api("/api/bots/run", {
          id: targetBotId,
          prompt,
          slug: currentProject() || "",
          background: true,
          mode: "auto",
        });

        if (res && res.ok !== false && !res.error) {
          logEntry.jobId = res.id || null;
          logEntry.status = res.id ? `Running (${res.id})` : "Dispatched";
          logEntry.output = `Command dispatched: ${res.cmd || "agy task running"}\nJob ID: ${res.id || "ok"}`;
          toast(`Dispatched to ${res.bot_name || "bot"}`, "ok");
          if (res.id) startJobPoll(targetBotId, res.id);
        } else {
          logEntry.status = "Error";
          logEntry.output = res?.error || "Execution failed";
          toast(res?.error || "Run failed", "err");
        }
      } catch (err) {
        logEntry.status = "Error";
        logEntry.output = String(err?.message || err);
        toast(String(err?.message || err), "err");
      } finally {
        isExecuting = false;
        shell();
      }
    };
  }

  // Edit Bot Button
  const editBtn = $("#editBotBtn");
  if (editBtn) {
    editBtn.onclick = () => {
      const bot = bots.find(b => b.id === editBtn.dataset.botId) || bots.find(b => b.id === selectedId);
      if (bot) openBotModal(bot);
    };
  }

  // Delete Bot Button
  const deleteBtn = $("#deleteBotBtn");
  if (deleteBtn) {
    deleteBtn.onclick = async () => {
      const botId = deleteBtn.dataset.botId || selectedId;
      const bot = bots.find(b => b.id === botId);
      if (!bot || bot.is_default) return;
      if (!confirm(`Delete teammate "${bot.name}"? This cannot be undone.`)) return;

      try {
        const res = await api("/api/bots/delete", {id: botId});
        if (res && res.ok) {
          stopBotPolls(botId);
          delete botLogs[botId];
          delete computerStatusByBot[botId];
          const remaining = bots.filter(b => b.id !== botId);
          selectedId = remaining[0]?.id || "";
          localStorage.setItem("kryzen.selectedBot", selectedId);
          toast(`Deleted ${bot.name}`, "ok");
          await refresh(true);
        } else {
          toast(res?.error || "Failed to delete teammate", "err");
        }
      } catch (err) {
        toast(err?.message || "Failed to delete teammate", "err");
      }
    };
  }

  // Check Computer Sandbox Status Button
  const checkComputerBtn = $("#checkComputerStatusBtn");
  if (checkComputerBtn) {
    checkComputerBtn.onclick = () => fetchComputerStatus(selectedId, false);
  }

  // Add Routine Toggle & Inline Form
  const addRoutineBtn = $("#addRoutineBtn");
  if (addRoutineBtn) {
    addRoutineBtn.onclick = () => {
      routineComposerOpen = !routineComposerOpen;
      shell();
      if (routineComposerOpen) $("#routineTitleInput")?.focus();
    };
  }
  const cancelRoutineBtn = $("#cancelRoutineBtn");
  if (cancelRoutineBtn) {
    cancelRoutineBtn.onclick = () => {
      routineComposerOpen = false;
      shell();
    };
  }
  const routineForm = $("#routineCreateForm");
  if (routineForm) {
    routineForm.onsubmit = async (e) => {
      e.preventDefault();
      const title = $("#routineTitleInput")?.value?.trim() || "Scheduled Routine";
      const schedule = $("#routineScheduleInput")?.value?.trim() || "0 9 * * 1-5";
      const prompt = $("#routinePromptInput")?.value?.trim();
      if (!prompt || !selectedId) return;

      try {
        const res = await api("/api/bots/routine", {
          id: selectedId,
          routine: {title, schedule, prompt, active: true},
        });
        if (res && res.ok) {
          routineComposerOpen = false;
          toast("Routine saved", "ok");
          await refresh(true);
        } else {
          toast(res?.error || "Failed to save routine", "err");
        }
      } catch (err) {
        toast(err?.message || "Failed to save routine", "err");
      }
    };
  }

  // Run Routine Buttons
  el.querySelectorAll(".run-routine-btn").forEach(btn => {
    btn.onclick = async () => {
      const botId = btn.dataset.botId || selectedId;
      const routineId = btn.dataset.routineId;
      if (!botId || !routineId) return;

      btn.disabled = true;
      try {
        const res = await api("/api/bots/routine/run", {
          id: botId,
          routine_id: routineId,
          slug: currentProject() || "",
        });
        if (res && res.ok !== false && !res.error) {
          if (!botLogs[botId]) botLogs[botId] = [];
          botLogs[botId].unshift({
            prompt: `Routine: ${routineId}`,
            status: res.id ? `Running (${res.id})` : "Dispatched",
            output: res.cmd ? `Dispatched routine (${res.cmd})\nJob ID: ${res.id || "ok"}` : "Routine execution started.",
            ts: Date.now(),
            jobId: res.id || null,
          });
          toast("Routine triggered", "ok");
          if (res.id) startJobPoll(botId, res.id);
          await refresh(true);
        } else {
          toast(res?.error || "Failed to run routine", "err");
        }
      } catch (err) {
        toast(err?.message || "Failed to run routine", "err");
      } finally {
        btn.disabled = false;
      }
    };
  });

  // Delete Routine Buttons
  el.querySelectorAll(".delete-routine-btn").forEach(btn => {
    btn.onclick = async () => {
      const botId = btn.dataset.botId || selectedId;
      const routineId = btn.dataset.routineId;
      if (!botId || !routineId) return;
      if (!confirm("Delete this routine?")) return;

      try {
        const res = await api("/api/bots/routine/delete", {
          id: botId,
          routine_id: routineId,
        });
        if (res && res.ok) {
          toast("Routine deleted", "ok");
          await refresh(true);
        } else {
          toast(res?.error || "Failed to delete routine", "err");
        }
      } catch (err) {
        toast(err?.message || "Failed to delete routine", "err");
      }
    };
  });

  // New Bot Button & Modal
  const newBtn = $("#newBotBtn");
  const modal = $("#botModal");
  if (newBtn && modal) {
    newBtn.onclick = () => openBotModal(null);
  }

  const closeBtn = $("#closeBotModalBtn");
  const cancelBtn = $("#cancelBotModalBtn");
  if (closeBtn && modal) closeBtn.onclick = () => modal.close();
  if (cancelBtn && modal) cancelBtn.onclick = () => modal.close();

  const botForm = $("#botForm");
  if (botForm && modal) {
    botForm.onsubmit = async (e) => {
      e.preventDefault();
      const editId = $("#formBotId").value.trim().toLowerCase();
      const existing = editId ? bots.find(b => b.id === editId) : null;
      const targetId = editId || $("#formId").value.trim().toLowerCase();
      const botData = {
        id: targetId,
        name: $("#formName").value.trim(),
        role: $("#formRole").value.trim(),
        model: $("#formModel").value,
        color: $("#formColor").value,
        description: $("#formDesc").value.trim(),
        instructions: $("#formInstructions").value.trim(),
        memory_scope: existing?.memory_scope || "isolated",
        thinking_level: existing?.thinking_level || "high",
        sandbox_type: existing?.sandbox_type || "bubblewrap",
        tools: existing?.tools || ["agy_run", "pc_shell", "pc_read_file", "pc_write_file"],
        routines: existing?.routines || [],
        is_default: existing?.is_default || false,
        created_at: existing?.created_at,
      };

      try {
        const res = await api("/api/bots/save", botData);
        if (res && res.ok) {
          selectedId = targetId;
          localStorage.setItem("kryzen.selectedBot", selectedId);
          toast("Teammate saved", "ok");
          modal.close();
          await refresh(true);
        } else {
          toast(res?.error || "Failed to save", "err");
        }
      } catch (err) {
        toast(err?.message || "Failed to save", "err");
      }
    };
  }

  // Refresh button
  const refBtn = $("#refreshBotsBtn");
  if (refBtn) refBtn.onclick = () => refresh(true);
}

/**
 * Refreshes the configured bots list from `/api/bots` and re-renders the workspace if active.
 * @param {boolean} [force=false] - Optional force refresh flag.
 * @returns {Promise<void>}
 */
export async function refresh(force = false) {
  try {
    const res = await api("/api/bots");
    if (res && res.ok && Array.isArray(res.bots)) {
      bots = res.bots;
      if (activeMode() === "bots") shell();
    }
  } catch (err) {
    console.error("Failed to load bots:", err);
  }
}

// Subscribe to mode change and clean up polling timers when leaving Bots mode
onMode(mode => {
  if (mode === "bots") {
    if (bots.length > 0) shell();
    refresh();
  } else {
    stopAllPolls();
  }
});

// Initial load
refresh().then(() => {
  if (activeMode() === "bots") shell();
});
