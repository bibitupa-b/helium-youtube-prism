// Shared settings schema and helpers for Helium Prism TUI for YouTube (GPL-3.0-only).

export const STORAGE_KEY = "helium_yt_prism_settings_v1";

export const DEFAULT_SETTINGS = Object.freeze({
  // Master & Visuals
  enableTuiTheme: true,
  enableShimmer: true,
  transparencyMode: false,
  compactGrid: false,
  hideChannelAvatars: false,
  hideMetadataNoise: false,

  // Feed & Distractions (Shorts + Category Chips hidden by default)
  hideShorts: true,
  hideCategoryChips: true,
  hidePromos: true,
  hideHomeFeed: false,
  hideSidebarRecs: false,
  hideComments: false,
  hideEndScreens: false,

  // Header & Navigation
  hideVoiceSearch: false,
  hideHeaderActions: false,
  hideSidebarExtra: false,
});

export const SETTING_ATTR_MAP = Object.freeze({
  enableTuiTheme: "data-prism-tui",
  enableShimmer: "data-prism-shimmer",
  transparencyMode: "data-prism-transparent",
  compactGrid: "data-prism-compact-grid",
  hideChannelAvatars: "data-prism-hide-avatars",
  hideMetadataNoise: "data-prism-hide-meta",
  hideShorts: "data-prism-hide-shorts",
  hideCategoryChips: "data-prism-hide-chips",
  hidePromos: "data-prism-hide-promos",
  hideHomeFeed: "data-prism-hide-home",
  hideSidebarRecs: "data-prism-hide-recs",
  hideComments: "data-prism-hide-comments",
  hideEndScreens: "data-prism-hide-endscreens",
  hideVoiceSearch: "data-prism-hide-voice",
  hideHeaderActions: "data-prism-hide-header-actions",
  hideSidebarExtra: "data-prism-hide-sidebar-extra",
});

export const POPUP_GROUPS = [
  {
    id: "distractions",
    title: "FEED & DISTRACTIONS",
    items: [
      {
        key: "hideShorts",
        label: "Hide Shorts",
        hint: "Shelves, sidebar tab, search & channel Shorts",
      },
      {
        key: "hideCategoryChips",
        label: "Hide Category Chips",
        hint: "Recommendation filters under search & sidebar",
      },
      {
        key: "hidePromos",
        label: "Hide Promos & Upsells",
        hint: "Playables, Premium nudges, merch & ad slots",
      },
      {
        key: "hideHomeFeed",
        label: "Zen Home (Hide Feed)",
        hint: "Search-first homepage without recommendations",
      },
      {
        key: "hideSidebarRecs",
        label: "Hide Up Next Sidebar",
        hint: "Focus mode on watch pages without related videos",
      },
      {
        key: "hideComments",
        label: "Hide Comments",
        hint: "Collapse comment threads on watch pages",
      },
      {
        key: "hideEndScreens",
        label: "Hide Video End Cards",
        hint: "Remove overlay cards at the end of videos",
      },
    ],
  },
  {
    id: "chrome",
    title: "HEADER & NAVIGATION",
    items: [
      {
        key: "hideVoiceSearch",
        label: "Hide Voice Search",
        hint: "Remove microphone icon next to search bar",
      },
      {
        key: "hideHeaderActions",
        label: "Hide Create & Alerts",
        hint: "Minimal top bar without upload/bell buttons",
      },
      {
        key: "hideSidebarExtra",
        label: "Hide Sidebar Explore",
        hint: "Strip Explore, More from YouTube & footer links",
      },
    ],
  },
  {
    id: "visuals",
    title: "VISUALS & DENSITY",
    items: [
      {
        key: "enableTuiTheme",
        label: "ASCII-2 / TUI Theme",
        hint: "Zero blur, sharp 1px borders & JetBrains Mono",
      },
      {
        key: "enableShimmer",
        label: "Prism WebGL2 Shimmer",
        hint: "24 FPS background shimmer (auto-pauses fullscreen)",
      },
      {
        key: "transparencyMode",
        label: "Transparency Mode",
        hint: "Remove dark card/panel fills to reveal live shimmer",
      },
      {
        key: "compactGrid",
        label: "Dense 4-Column Grid",
        hint: "Show 4 crisp TUI cards per row on desktop",
      },
      {
        key: "hideChannelAvatars",
        label: "Hide Card Avatars",
        hint: "Strip circular channel icons in video feeds",
      },
      {
        key: "hideMetadataNoise",
        label: "Hide Views & Dates",
        hint: "Show clean title + channel name only",
      },
    ],
  },
];

export function normalizeSettings(raw) {
  const merged = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw === "object") {
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (typeof raw[key] === "boolean") {
        merged[key] = raw[key];
      }
    }
  }
  return merged;
}

export function applySettingsToRoot(root, settings) {
  if (!root) return;
  for (const [key, attr] of Object.entries(SETTING_ATTR_MAP)) {
    root.setAttribute(attr, settings[key] ? "1" : "0");
  }
}
