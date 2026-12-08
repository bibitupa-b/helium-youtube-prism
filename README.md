# Helium Prism TUI for YouTube

![Helium Prism TUI for YouTube](docs/assets/helium-prism-readme.png)

**[Download latest release](https://github.com/bibitupa-b/helium-youtube-prism/releases/latest)**

A lightweight, zero-blur **ASCII-2 / TUI** overhaul for `youtube.com` built as a standalone Manifest V3 extension for **Helium** (and other Chromium browsers) — complete with a live **TUI Settings Popup** for toggling distractions on the fly.

Designed to match the **Helium Prism** aesthetic alongside [helium-ytmusic-prism](https://github.com/bibitupa-b/helium-ytmusic-prism): a 24 FPS WebGL2 Shimmer backdrop, **JetBrains Mono** typography, sharp `0–2px` terminal frames, indigo player controls, and **minimal permissions (`storage` only)**.

---

## Showcase

### Clean Home Feed (Shorts & Category Chips Hidden by Default)
![Home Feed](assets/showcase-home.png)

### Watch Page (Theater & Default Modes + TUI Up Next & Comments)
![Watch Page](assets/showcase-watch.png)

### Live TUI Settings Popup & One-Click Presets
![Settings Popup](assets/showcase-popup.png)

---

## Features

- **Live TUI Settings Popup (`chrome.storage.sync`):**
  - **One-click presets:** `DEFAULT`, `MINIMAL`, and `ZEN FOCUS`.
  - Changes apply **instantly across all open YouTube tabs** with zero page reload and zero FOUC on load.
  - **Hidden by default:**
    - **Shorts** everywhere (Home shelves, Search results, Watch sidebar, Left sidebar & Mini-guide, Channel Shorts tabs).
    - **Category / Recommendation Filter Chips** under the search bar and above Watch recommendations — cleanly reclaiming the `56px` frosted header bar height.
    - **Promos & Upsells** (Playables, Premium nudges, Merch shelves, Ad slots).
  - **Optional 1-click toggles:**
    - **Zen Home** — hides the Home recommendation grid and displays a clean ASCII search-first start screen (keeps Subscriptions, History, and Watch Later intact).
    - **Hide Up Next Sidebar** — centers the Watch player in distraction-free Focus Mode.
    - **Hide Comments** & **Hide Video End Cards**.
    - **Hide Voice Search**, **Hide Create & Alerts**, **Hide Sidebar Explore & Footer**.
    - **Transparency Mode** — strips dark card/panel fills and outlines so the animated Prism WebGL2 Shimmer shines straight through the feed, sidebar, and watch page.
    - **Dense 4-Column Grid**, **Hide Card Avatars**, **Hide Views & Dates**, and master toggles for **ASCII-2 / TUI Theme** and **Prism WebGL2 Shimmer**.
- **Helium Prism WebGL2 Shimmer (24 FPS):**
  - Authentic Helium Prism GLSL shimmer & grain renderer (`ogl`), throttled to ~24 FPS.
  - Automatically pauses on hidden tabs, in **Fullscreen video playback**, and when `prefers-reduced-motion: reduce` is enabled.
  - Subtle shimmer wave emphasis on SPA page navigation (`yt-navigate-finish`).
- **Zero-Blur Performance:**
  - Eliminates YouTube's heavy `backdrop-filter: blur(48px)` frosted glass (`#frosted-glass`) and ambient `#cinematics` canvas.
  - Uses `content-visibility: auto` with `contain-intrinsic-size` on off-screen feed cards and comment threads for smooth scrolling.
- **Cohesive Visual Polish:**
  - Helium Prism indigo YouTube brand mark, indigo player progress bar & scrubber, sharp `0px` thumbnails, framed TUI cards, styled corner miniplayer (`ytd-miniplayer`), and crisp comment creator badges.
  - **JetBrains Mono** typography (with `ui-monospace` fallback) and `tabular-nums` for durations and timestamps.
  - Strictly **Trusted Types compliant** (zero `innerHTML`) and privacy-first (**only** requires the `storage` permission).

---

## Installation (Unpacked)

1. Download the latest ZIP from **[Releases](https://github.com/bibitupa-b/helium-youtube-prism/releases/latest)** and extract it (or clone this repo).
2. Open `chrome://extensions` (or `helium://extensions`) in your browser.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted `helium-youtube-prism` folder.
5. Open or refresh `https://www.youtube.com` and click the extension icon to customize your toggles.

*(For the full typography experience, install [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono/releases) on your system.)*

---

## Building from Source

Requires [Bun](https://bun.sh):

```bash
bun install
bun run build
```

This bundles `src/prism.js` (+ GLSL shaders from `src/vendor/prism/`) into `scripts/prism.js`, and `src/popup.js` into `popup/popup.js`.

---

## Companion Extension

- **[helium-ytmusic-prism](https://github.com/bibitupa-b/helium-ytmusic-prism)** — matching ASCII-2 / TUI + Helium Prism WebGL2 Shimmer extension for `music.youtube.com`.

---

## License & Credits

- Licensed under **GPL-3.0-only** (see [LICENSE](LICENSE)) because it bundles the [Helium Prism](https://github.com/imputnet/helium-prism) WebGL Shimmer renderer and shaders (`GPL-3.0-only`) alongside [OGL](https://github.com/oframe/ogl) (`Unlicense`).
- Inspired by [exsesx/helium-new-tab](https://github.com/exsesx/helium-new-tab).
