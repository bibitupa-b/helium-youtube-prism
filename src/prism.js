// Helium Prism TUI for YouTube — Content Script (GPL-3.0-only).
// Zero innerHTML (Trusted Types safe), 24 FPS throttled WebGL2 Shimmer,
// live chrome.storage.sync toggles, and SPA-aware YouTube DOM helpers.

import {
  IDLE_WAVE,
  createGradientShimmerRenderer,
  getRandomWavePhase,
  isIntroComplete,
  triggerSpeedUpAnimation,
  updateSpeedUpAnimation,
} from "./vendor/prism/gradient-shimmer.ts";
import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  applySettingsToRoot,
  normalizeSettings,
} from "./settings.js";

const TARGET_FPS = 24;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
const MAX_DELTA_MS = 100;

let settings = { ...DEFAULT_SETTINGS };
let shimmerController = null;
let sweepScheduled = false;
let lastRoute = "";

function readCachedSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function writeCachedSettings(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function getPageType(pathname = window.location.pathname) {
  if (pathname === "/" || pathname === "") return "home";
  if (pathname.startsWith("/watch")) return "watch";
  if (pathname.startsWith("/results")) return "search";
  if (pathname.startsWith("/feed/subscriptions")) return "subscriptions";
  if (pathname.startsWith("/shorts")) return "shorts";
  if (
    pathname.startsWith("/@") ||
    pathname.startsWith("/channel/") ||
    pathname.startsWith("/c/") ||
    pathname.startsWith("/user/")
  ) {
    return "channel";
  }
  return "other";
}

function syncRouteAttribute() {
  const pageType = getPageType();
  document.documentElement.setAttribute("data-prism-page", pageType);
  return pageType;
}

function applyAllSettings(nextSettings) {
  settings = normalizeSettings(nextSettings);
  writeCachedSettings(settings);
  applySettingsToRoot(document.documentElement, settings);
  if (shimmerController) {
    shimmerController.syncEnabled();
  }
  scheduleDomSweep();
}

// ---------------------------------------------------------------------------
// 24 FPS WebGL2 Helium Prism Shimmer Background
// ---------------------------------------------------------------------------
function createShimmerController() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let canvas = null;
  let renderer = null;
  let rafId = 0;
  let lastFrameTime = 0;
  let lastTickTime = 0;
  let wavePhase = getRandomWavePhase();
  let secondaryWavePhase = getRandomWavePhase();
  let introAnimation = null;
  let speedUpAnimation = null;
  let contextLost = false;
  let resizeTimer = 0;

  function shouldRun() {
    if (contextLost) return false;
    if (!settings.enableShimmer) return false;
    if (document.hidden) return false;
    if (document.fullscreenElement) return false;
    if (reducedMotion.matches) return false;
    return true;
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return canvas;
    const host = document.body || document.documentElement;
    if (!host) return null;

    canvas = document.getElementById("helium-prism-bg");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "helium-prism-bg";
      canvas.setAttribute("aria-hidden", "true");
      host.prepend(canvas);
    }

    canvas.addEventListener(
      "webglcontextlost",
      (ev) => {
        ev.preventDefault();
        contextLost = true;
        stop();
      },
      { passive: false }
    );
    return canvas;
  }

  function initRenderer() {
    if (renderer || contextLost) return Boolean(renderer);
    const el = ensureCanvas();
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;

    try {
      renderer = createGradientShimmerRenderer(el);
    } catch {
      renderer = null;
    }

    if (renderer) {
      introAnimation = { startedAt: performance.now() };
      return true;
    }
    return false;
  }

  function renderFrame(now) {
    if (!renderer) return;
    if (lastTickTime === 0) lastTickTime = now;
    const deltaMs = Math.min(MAX_DELTA_MS, Math.max(0, now - lastTickTime));
    lastTickTime = now;
    const deltaSeconds = deltaMs / 1000;

    const speedUpState = updateSpeedUpAnimation(now, speedUpAnimation);
    speedUpAnimation = speedUpState.animation;

    wavePhase += deltaSeconds * IDLE_WAVE.speed * speedUpState.multiplier;
    secondaryWavePhase +=
      deltaSeconds * IDLE_WAVE.secondarySpeed * speedUpState.multiplier;

    if (
      introAnimation &&
      isIntroComplete(now, introAnimation, renderer.getStripeCount())
    ) {
      introAnimation = null;
    }

    renderer.render({
      time: now,
      wavePhase,
      secondaryWavePhase,
      introStartedAt: introAnimation ? introAnimation.startedAt : null,
      shineProgress: speedUpState.shineProgress,
    });
  }

  function loop(now) {
    rafId = 0;
    if (!shouldRun()) return;
    if (!renderer && !initRenderer()) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    if (now - lastFrameTime >= FRAME_INTERVAL_MS) {
      lastFrameTime = now;
      renderFrame(now);
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (!shouldRun()) return;
    ensureCanvas();
    if (canvas) canvas.hidden = false;
    if (!rafId) {
      lastTickTime = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function syncEnabled() {
    if (!settings.enableShimmer) {
      stop();
      if (canvas) canvas.hidden = true;
      return;
    }
    ensureCanvas();
    if (canvas) canvas.hidden = false;
    if (shouldRun()) {
      start();
    } else {
      stop();
    }
  }

  function emphasize() {
    if (!renderer || !shouldRun()) return;
    speedUpAnimation = triggerSpeedUpAnimation(performance.now(), speedUpAnimation);
  }

  function onResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (renderer && shouldRun()) {
        renderer.resize();
        renderFrame(performance.now());
      }
    }, 150);
  }

  document.addEventListener("visibilitychange", syncEnabled, { passive: true });
  document.addEventListener("fullscreenchange", syncEnabled, { passive: true });
  reducedMotion.addEventListener("change", syncEnabled);
  window.addEventListener("resize", onResize, { passive: true });

  return { start, stop, syncEnabled, emphasize };
}

// ---------------------------------------------------------------------------
// Zen Home Banner (Trusted Types safe: zero innerHTML)
// ---------------------------------------------------------------------------
function ensureZenHomeBanner() {
  const existing = document.getElementById("helium-prism-zen");
  const isZenActive =
    settings.hideHomeFeed && document.documentElement.getAttribute("data-prism-page") === "home";

  if (!isZenActive) {
    if (existing) existing.hidden = true;
    return;
  }

  if (existing) {
    existing.hidden = false;
    return;
  }

  const host =
    document.querySelector('ytd-browse[page-subtype="home"]') ||
    document.querySelector("ytd-page-manager");
  if (!host) return;

  const box = document.createElement("section");
  box.id = "helium-prism-zen";
  box.setAttribute("aria-label", "Helium Prism Zen Mode");

  const header = document.createElement("div");
  header.className = "prism-zen-head";
  header.textContent = "┌──[ HELIUM PRISM // ZEN HOME ]────────────────────────┐";

  const title = document.createElement("h2");
  title.className = "prism-zen-title";
  title.textContent = "RECOMMENDATION FEED PAUSED";

  const sub = document.createElement("p");
  sub.className = "prism-zen-sub";
  sub.textContent =
    "Search intentionally or jump straight to your subscriptions. Toggle anytime from the Helium Prism popup.";

  const actions = document.createElement("div");
  actions.className = "prism-zen-actions";

  const searchBtn = document.createElement("button");
  searchBtn.type = "button";
  searchBtn.className = "prism-zen-btn prism-zen-btn-primary";
  searchBtn.textContent = "[ / FOCUS SEARCH ]";
  searchBtn.addEventListener("click", () => {
    const input = document.querySelector(
      "input.ytSearchboxComponentInput, ytd-searchbox input#search"
    );
    if (input) {
      input.focus();
      input.select?.();
    }
  });
  actions.appendChild(searchBtn);

  const navLinks = [
    { label: "[ SUBSCRIPTIONS ]", href: "/feed/subscriptions" },
    { label: "[ WATCH LATER ]", href: "/playlist?list=WL" },
    { label: "[ HISTORY ]", href: "/feed/history" },
  ];

  for (const item of navLinks) {
    const a = document.createElement("a");
    a.className = "prism-zen-btn";
    a.href = item.href;
    a.textContent = item.label;
    actions.appendChild(a);
  }

  box.appendChild(header);
  box.appendChild(title);
  box.appendChild(sub);
  box.appendChild(actions);

  host.prepend(box);
}

// ---------------------------------------------------------------------------
// Lightweight DOM Markers (Localized Shorts nav, Explore sections, Promos)
// ---------------------------------------------------------------------------
const SHORTS_TEXT_RE = /^\s*shorts\s*$/i;
const EXTRA_SECTION_HREFS = [
  "/gaming",
  "/feed/trending",
  "/feed/courses",
  "/feed/podcasts",
  "/feed/storefront",
  "/premium",
  "/playables",
  "music.youtube.com",
  "kids.youtube.com",
  "tv.youtube.com",
];

function sweepDom() {
  sweepScheduled = false;
  syncRouteAttribute();
  ensureZenHomeBanner();

  // 1. Mark Shorts items in both full guide & mini guide (handles href=null)
  const navEntries = document.querySelectorAll(
    "ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer"
  );
  for (const entry of navEntries) {
    if (entry.hasAttribute("data-prism-shorts-nav")) continue;
    const link = entry.querySelector("a");
    const titleAttr = (link?.getAttribute("title") || "").trim();
    const hrefAttr = (link?.getAttribute("href") || "").trim();
    const labelText = (
      entry.querySelector("yt-formatted-string.title, span.title")?.textContent || ""
    ).trim();

    if (
      hrefAttr === "/shorts" ||
      hrefAttr.startsWith("/shorts/") ||
      SHORTS_TEXT_RE.test(titleAttr) ||
      SHORTS_TEXT_RE.test(labelText)
    ) {
      entry.setAttribute("data-prism-shorts-nav", "1");
    }
  }

  // 2. Mark Explore / More from YouTube sections in left guide drawer
  const guideSections = document.querySelectorAll("ytd-guide-section-renderer");
  for (const section of guideSections) {
    if (section.hasAttribute("data-prism-guide-extra")) continue;
    const links = section.querySelectorAll("a[href]");
    let isExtra = false;
    for (const a of links) {
      const href = a.getAttribute("href") || "";
      if (EXTRA_SECTION_HREFS.some((pat) => href.includes(pat))) {
        isExtra = true;
        break;
      }
    }
    if (isExtra) {
      section.setAttribute("data-prism-guide-extra", "1");
    }
  }

  // 3. Mark Playables / Promo rich sections on Home & Search
  const richSections = document.querySelectorAll("ytd-rich-section-renderer");
  for (const sec of richSections) {
    if (sec.hasAttribute("data-prism-promo")) continue;
    if (
      sec.querySelector(
        'a[href*="/playables"], ytd-statement-banner-renderer, ytd-brand-video-shelf-renderer, ytd-primetime-promo-renderer, ytd-inline-survey-renderer'
      )
    ) {
      sec.setAttribute("data-prism-promo", "1");
    }
  }
}

function scheduleDomSweep() {
  if (sweepScheduled) return;
  sweepScheduled = true;
  requestAnimationFrame(sweepDom);
}

// ---------------------------------------------------------------------------
// Boot (synchronous zero-FOUC apply at document_start + async storage sync)
// ---------------------------------------------------------------------------
settings = readCachedSettings();
applySettingsToRoot(document.documentElement, settings);
lastRoute = window.location.href;
syncRouteAttribute();

async function hydrateStorage() {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.sync) {
      const stored = await chrome.storage.sync.get(STORAGE_KEY);
      if (stored && stored[STORAGE_KEY]) {
        applyAllSettings(stored[STORAGE_KEY]);
      } else {
        // Persist defaults on first install so popup & content stay aligned.
        await chrome.storage.sync.set({ [STORAGE_KEY]: settings });
      }

      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "sync" || !changes[STORAGE_KEY]) return;
        applyAllSettings(changes[STORAGE_KEY].newValue);
      });
    }
  } catch {
    // Fallback to cached/default settings if chrome.storage is unavailable.
  }
}

function onDomReady() {
  shimmerController = createShimmerController();
  shimmerController.syncEnabled();
  scheduleDomSweep();

  // Observe YouTube SPA navigation & dynamic shelves/guide rendering
  window.addEventListener(
    "yt-navigate-finish",
    () => {
      syncRouteAttribute();
      scheduleDomSweep();
      if (window.location.href !== lastRoute) {
        lastRoute = window.location.href;
        shimmerController?.emphasize();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "popstate",
    () => {
      syncRouteAttribute();
      scheduleDomSweep();
    },
    { passive: true }
  );

  const observerTarget = document.querySelector("ytd-app") || document.body;
  if (observerTarget) {
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          scheduleDomSweep();
          break;
        }
      }
    });
    mo.observe(observerTarget, { childList: true, subtree: true });
  }
}

hydrateStorage();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", onDomReady, { once: true });
} else {
  onDomReady();
}
