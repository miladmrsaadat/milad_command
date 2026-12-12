# Milad Command · local developer preview

Standalone Tauri 2, React and TypeScript widget. The feature branch starts at an empty local checkpoint 372e1a7e9f1690eba1b7dbfddf3632fd31df7a1d. No accessible remote desktop app or bundled application source was found. The separate baseline checkout and Git bundle remain in /workspace/scratch. No portal changes are needed for this preview.

## Run

Extract the Windows x64 ZIP into a folder, keep WebView2Loader.dll beside milad-command.exe and run the executable on Windows 10/11 with the Microsoft Edge WebView2 runtime. Unsigned developer build cross-compiled on Debian 13. Windows runtime verification remains outstanding. For the browser edition, serve Milad-Command.html on localhost and open it in current Chromium. For example, from a folder containing just that HTML run `python -m http.server 4173 --bind 127.0.0.1` and visit http://127.0.0.1:4173/Milad-Command.html. Direct file navigation was blocked by the test environment. Keep the same origin to retain browser drafts.

Use Home to collapse, the plus to toggle capture, Ctrl+K to search, Escape to close and the clock for the calendar. Drag AI directory rows to reorder and use the eye to hide cards. Windows has a draggable header/logo, pin, a folder picker and four fixed system tools. On mobile the dock scrolls horizontally. Captures require Review and Save locally. Closing before saving loses unsaved edits. No upload, credentials, background sync or credit consumption. External launch buttons open a browser only on click. Portal links assume the owner's local portal is running on its first default port 8765. Check that process before use. No automatic port detection, authentication or live service verification.

## Local data

Windows stores unencrypted drafts, preferences and folder paths in %LOCALAPPDATA%/com.miladsaadat.command/command-v1.sqlite. Do not enter credentials or sensitive information. To back up, close every instance and copy the app data directory to a private location. Restore with the app closed after saving a copy of the current data. Removing the extracted application leaves data intact. The browser build uses a separate IndexedDB database named milad-command-v1. Clearing site data removes drafts. No browser-to-native migration or backup UI yet.

## Reproduce

Use Node 24, npm and stable Rust. Run `npm ci`, `npm run build`, `npm test`, and `cargo test --locked --manifest-path tests/native/Cargo.toml`. For interactive browser development run `npm run dev`. For production browser smoke tests use `npm run preview -- --port 4173`, then in another shell run `npx playwright install ffmpeg` and `node tests/smoke.mjs`. Set CHROMIUM to the browser executable if outside /usr/bin/chromium. Run `node tests/portable.mjs` followed by `node tests/standalone.mjs` to build and check the self-contained HTML. Tests use disposable profiles and synthetic input marked TEST.

On Windows install the Tauri 2 prerequisites including MSVC build tools, Windows SDK and WebView2. Run `npm run tauri dev` or `npm run tauri build`. NSIS/MSI targets are configured but untested. The Linux cross-build used MinGW-w64 and `cargo build --locked --release --features custom-protocol --target x86_64-pc-windows-gnu --manifest-path src-tauri/Cargo.toml` after the frontend build. Package the EXE with the matching x64 WebView2 loader.

## Evidence and scope

The supplied ZIP contained 2797.png as its only visual, two Markdown briefs, START-CODEX.txt and README.md. Both master prompt copies matched. The reference guided glass, dock, rounded photo cards and companion panel. Source inspections at main HEAD used read-only local snapshots of these repositories.

- miladmrsaadat/milad-portal at 5fbb09ff3801ac406e06293a040ddc73ef7da162. multi-file/index.html provided five inline provider symbols. multi-file/assets provided logo-milad-v2-256.png, Estedad and OFL, agents/*.webp and js/agents.js IDs and roles. The app icons derive from the same logo. This roster has ten internal agents, no Sara. Five external assistants are separate. No live status. Review brand rights before distribution.
- miladmrsaadat/milad-audio-portal at db7f1794c761ae405c613eb6e4edbc48261fecef. app/public/hall supplied the conductor, editor, projects and piano cards as existing workspace art. No dedicated film artwork was verified. The editor tile uses the audio editor image. These photos convey navigation only.
- Browser screenshots and recording show Chromium viewport tests on Linux. Native support for the single transparent window, resizing, Explorer, tools and pin still needs on-device verification. Tests exercise work-area arithmetic at 1x, 1.5x and 2x only. Motion uses reversible web panel transitions inside one window. No native surface capture or vacuum warp.
- Deferred desktop work includes independent windows, tray/global shortcut, monitor change and resume handling, saved bounds, startup, native glass, hover/snap, performance profiling, installed app inventory, custom launchers, attachments and voice. No signed installer, live data feeds, authorized music player, quota engine or remote capture. See BRIDGE.md.
