# Milad Command 0.4.0

A standalone desktop widget and mobile companion for [Milad Portal](https://github.com/miladmrsaadat/milad-portal). Development preview. Read [the Persian guide](GUIDE-FA.md) and [connector contract](BRIDGE.md).

[Feature audit](docs/COMPLIANCE.md) · [Read-only integrations](docs/ADAPTERS.md) · [Persian illustrated guide](docs/Guide-FA.pdf) · [Windows recording](docs/Windows-04.mp4) · [Windows measurements](docs/windows-checks.txt) · [Browser video](docs/Walkthrough.mp4)

![Persian desktop](docs/screens/new-rtl.png)

## Test on Windows

For the full local kit extract everything first, including Runtime, Portal, Windows and dist. Run Start-Desktop.cmd to start the native desktop dock alongside the local portal. Keep the terminal and portal tab open. Pair the two surfaces with the short-lived code as described in BRIDGE.md. Start-Command.cmd runs the browser alternative. Choose one launcher. The kit includes Python 3.14.11 x64 from python.org, its license, and the pinned portal runtime. The source checkout excludes these external runtimes. Use a fresh test profile if you already have portal data elsewhere.

For a standalone widget use [the installer](packages/Milad-Command-Setup.exe) or [the portable archive](packages/Milad-Command-Portable.zip). The [Android APK](packages/Milad-Command-test.apk) is a separately signed trial. Windows installers require an existing WebView2 runtime.

## Desktop and browser

Use Node 24, npm and Python 3.10+. Install with `npm ci`, then run `npm run build`. Serve the widget alone with `python -m http.server 4173 --bind 127.0.0.1 --directory dist`. Open http://127.0.0.1:4173/ in a current Chromium browser. Install from the browser menu for offline use after the initial cache finishes. Use the same origin and browser profile each time. For a single-file HTML build, run `node tests/portable.mjs` after building. Serve it over loopback. The standalone file has no service worker.

Use a separate, clean copy of milad-portal at commit 5fbb09ff3801ac406e06293a040ddc73ef7da162. Keep project data backed up. Run `python bridge/start.py /path/to/milad-portal/multi-file` from this checkout. See BRIDGE.md before pairing. No portal repository change or GitHub token is required. The local delivery ZIP includes the matching portal runtime and a Windows launcher. If another local server is on 8765 or 4173, the launcher stops. Do not start a second portal profile for the same data.

Windows 10/11 x64 requires WebView2. Keep the loader shipped with the cross-build beside the EXE. The EXE is unsigned. Use Ctrl+Alt+M to hide/show the widget if the shortcut is available, or use the tray menu. Ctrl+K searches while focused. Escape closes the active panel. Native file shortcuts select a file in Explorer. Directory shortcuts open Explorer. Browser shortcuts need the File System Access API and only preview supported media. Cover photos up to 8 MiB can be PNG, JPEG, WebP, GIF or AVIF subject to decoder support. They remain local, including original metadata. Removing a shortcut leaves the target intact.

Rebuild on Windows with the standard Tauri 2 prerequisites, Rust stable, MSVC and Windows SDK. Run `npm run tauri dev` or `npm run tauri build`. Linux cross-build used MinGW-w64 and `cargo build --locked --release --features custom-protocol --target x86_64-pc-windows-gnu --manifest-path src-tauri/Cargo.toml` after the web build. The NSIS installer and the portable executable were exercised on Windows Server 2025. Windows 10/11 hardware, mixed-DPI recovery, GPU acceleration and signing remain open.

## Mobile

The Android test app bundles the same HTML, opens an optional foreground floating shortcut only after explicit overlay permission and user action, and includes a home screen launcher widget. Android 8+ with a current system WebView is required. Files use the platform document picker. Optional USB access to the desktop connector uses a device-side loopback connection only. A test signature is used. It is not a Play Store build. A fresh test certificate cannot update an older install. Protect existing local drafts before changing installations.

Build after `node tests/portable.mjs` using JDK 21, Eclipse compiler 3.39, Android platform 35, build-tools 35 and zip. Set TOOLS to the build-tools directory, ANDROID_JAR to the platform android.jar and ECJ to the Eclipse compiler JAR, then run `bash mobile/android/build.sh`. Optional MC_KEYSTORE and MC_PASS supply a private development key. No keys are committed.

The iOS 17 companion and WidgetKit home shortcut are source only. On macOS, build the standalone HTML first, run `xcodegen generate` in mobile/ios, select a signing team for both targets and verify with Xcode on device. No IPA was generated. Local storage, WebKit compatibility and widget launching still need verification. No phone-wide iOS overlay or remote data service is included.

## Reproduce the checks

- `npm test` and `cargo test --locked --manifest-path tests/native/Cargo.toml`.
- With the built widget on localhost port 4173, run `npx playwright install ffmpeg`, then `node tests/smoke.mjs`, `node tests/standalone.mjs` and `node tests/images.mjs`. Set CHROMIUM if outside /usr/bin/chromium. The image test uses simulated handles with real cover file inputs.
- With 8765 free and the widget on port 4173, run `node tests/integration.mjs /path/to/milad-portal/multi-file`. This starts its own adapter and uses temporary Chromium profiles. The test only inserts synthetic inbox items. See [receipts](docs/tests.txt).

## Provenance and boundaries

The default ten animated WebP avatars come from multi-file/assets/orbit/avatars at the main portal revision above. The original stills in src/portraits are used for reduced motion. The v6 gallery uses the ten matching WebM clips and poster files from feat/portrait-command-portal at f8609bf7bd6ec7657ca98a8a8be26b6d987e2eb0. Specialty portraits are not reassigned to unrelated agent IDs. Logo, symbols, Estedad and audio portal cards are credited in docs/history. The 0.1 historical notes describe the earlier build only.

SQLite and browser storage are local and unencrypted. Never enter secrets in captures. With the app closed, back up %LOCALAPPDATA%/com.miladsaadat.command/ before changing versions. No network sync runs until pairing and explicit requests. Automatic generation, remote account polling, production deployment and voice input are disabled. The official Suno session connector was used outside the widget. Open a trusted private milad.suno/1 index in Music archive to browse metadata and see separate balances in the same window. No account data ships in this repository. Local tracks are copied into IndexedDB. Public quotes require an explicit refresh.

## Packaging and validation

To reproduce the per-user NSIS installer on the MinGW cross-build, create evidence/ and run makensis packaging/installer.nsi with NSIS 3.11 after cargo build. The installer places the x64 binary, loader and font license in the current user's Programs directory and adds Start and desktop shortcuts. It requires WebView2 already installed. Exit through the tray before uninstall. User data is preserved. With the app closed restore a compatible backup to the same application data folder after preserving the current folder separately.

With localhost port 4173 running, execute node tests/audit.mjs (requires system FFmpeg and Playwright FFmpeg), node tests/private-index.mjs (synthetic by default), node tests/feeds.mjs and node tests/performance.mjs on Linux. Only use the optional --live flag on the feed test for three public HTTPS requests. The private index test optionally takes a local path and does not print metadata. Run node tests/workspace.mjs after audit.mjs creates the test tone. See docs/tests-v4.txt for results. Earlier reports are historical.

Walkthrough.mp4 uses a local test tone and a manual example in Chromium. Windows-04.mp4 shows native windows on the Windows Server 2025 test desktop. The recording is sampled more slowly than the animation. See [run 49072253498](https://github.com/miladmrsaadat/milad_command/actions/runs/49072253498) for the Windows job. It checks installation, installed application inventory, reversal, exact restored dimensions and uninstall. tests/windows.ps1 runs the desktop checks against the extracted portable folder. Only the GitHub-hosted test desktop is recorded.

To reproduce the PDF, use the tracked screenshots and run node docs/guide.mjs with Chromium installed. Run node docs/screenshots.mjs against the web build to regenerate Persian module views.

[Native portal delivery on Windows](https://github.com/miladmrsaadat/milad_command/actions/runs/49072826719) tests the embedded runtime, paired portal, actual portable WebView2 controls, acknowledgement and persistence after portal reload.
