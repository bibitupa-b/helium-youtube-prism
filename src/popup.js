import {
  DEFAULT_SETTINGS,
  POPUP_GROUPS,
  STORAGE_KEY,
  normalizeSettings,
} from "./settings.js";

const PRESETS = {
  default: { ...DEFAULT_SETTINGS },
  minimal: {
    ...DEFAULT_SETTINGS,
    hideShorts: true,
    hideCategoryChips: true,
    hidePromos: true,
    hideVoiceSearch: true,
    hideHeaderActions: true,
    hideSidebarExtra: true,
    hideChannelAvatars: true,
    hideMetadataNoise: true,
    hideEndScreens: true,
    compactGrid: true,
  },
  focus: {
    ...DEFAULT_SETTINGS,
    hideShorts: true,
    hideCategoryChips: true,
    hidePromos: true,
    hideHomeFeed: true,
    hideSidebarRecs: true,
    hideComments: true,
    hideEndScreens: true,
    hideVoiceSearch: true,
    hideHeaderActions: true,
    hideSidebarExtra: true,
  },
};

let currentSettings = { ...DEFAULT_SETTINGS };
const inputByKey = new Map();
let statusTimer = null;

function setStatus(text, flash = false) {
  const el = document.getElementById("prism-status");
  if (!el) return;
  el.textContent = text;
  if (statusTimer) clearTimeout(statusTimer);
  if (flash) {
    statusTimer = setTimeout(() => {
      el.textContent = "● LIVE SYNC READY";
    }, 1500);
  }
}

function matchesPreset(settings, preset) {
  return Object.keys(DEFAULT_SETTINGS).every((k) => settings[k] === preset[k]);
}

function syncUI() {
  for (const [key, input] of inputByKey.entries()) {
    input.checked = Boolean(currentSettings[key]);
  }
  const presetBtns = document.querySelectorAll(".prism-preset-btn");
  for (const btn of presetBtns) {
    const presetName = btn.getAttribute("data-preset");
    const preset = PRESETS[presetName];
    btn.classList.toggle("is-active", Boolean(preset && matchesPreset(currentSettings, preset)));
  }
}

async function saveSettings(nextSettings, label = "SAVED · APPLIED LIVE") {
  currentSettings = normalizeSettings(nextSettings);
  syncUI();
  try {
    await chrome.storage.sync.set({ [STORAGE_KEY]: currentSettings });
    setStatus(`● ${label}`, true);
  } catch (err) {
    setStatus("▲ STORAGE ERROR", false);
    console.error("[Helium Prism YT] Failed saving settings:", err);
  }
}

function renderGroups() {
  const root = document.getElementById("prism-groups");
  if (!root) return;
  root.textContent = "";

  const supportsNativeSwitch = "switch" in HTMLInputElement.prototype;

  for (const group of POPUP_GROUPS) {
    const section = document.createElement("section");
    section.className = "prism-group";
    section.setAttribute("aria-labelledby", `group-${group.id}`);

    const heading = document.createElement("h2");
    heading.className = "prism-group-title";
    heading.id = `group-${group.id}`;
    heading.textContent = `── ${group.title} ──`;
    section.appendChild(heading);

    const list = document.createElement("div");
    list.className = "prism-list";

    for (const item of group.items) {
      const row = document.createElement("label");
      row.className = "prism-row";
      row.setAttribute("for", `toggle-${item.key}`);

      const textWrap = document.createElement("span");
      textWrap.className = "prism-row-text";

      const title = document.createElement("span");
      title.className = "prism-row-label";
      title.textContent = item.label;

      const hint = document.createElement("span");
      hint.className = "prism-row-hint";
      hint.textContent = item.hint;

      textWrap.appendChild(title);
      textWrap.appendChild(hint);

      const input = document.createElement("input");
      input.type = "checkbox";
      input.id = `toggle-${item.key}`;
      input.className = "prism-switch";
      input.setAttribute("switch", "");
      if (!supportsNativeSwitch) {
        input.setAttribute("role", "switch");
      }
      input.checked = Boolean(currentSettings[item.key]);
      input.addEventListener("change", () => {
        saveSettings({
          ...currentSettings,
          [item.key]: input.checked,
        });
      });

      inputByKey.set(item.key, input);
      row.appendChild(textWrap);
      row.appendChild(input);
      list.appendChild(row);
    }

    section.appendChild(list);
    root.appendChild(section);
  }
}

async function init() {
  const verEl = document.getElementById("prism-version");
  try {
    const manifest = chrome.runtime.getManifest();
    if (verEl && manifest?.version) {
      verEl.textContent = `v${manifest.version}`;
    }
  } catch {
    // Fallback version stays in markup.
  }

  renderGroups();

  const presetBtns = document.querySelectorAll(".prism-preset-btn");
  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      const presetName = btn.getAttribute("data-preset");
      const preset = PRESETS[presetName];
      if (!preset) return;
      saveSettings(preset, `PRESET: ${presetName.toUpperCase()}`);
    });
  }

  try {
    const stored = await chrome.storage.sync.get(STORAGE_KEY);
    currentSettings = normalizeSettings(stored?.[STORAGE_KEY]);
    syncUI();
  } catch (err) {
    console.error("[Helium Prism YT] Failed loading settings:", err);
    syncUI();
  }

  if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync" || !changes[STORAGE_KEY]) return;
      currentSettings = normalizeSettings(changes[STORAGE_KEY].newValue);
      syncUI();
    });
  }
}

init();
