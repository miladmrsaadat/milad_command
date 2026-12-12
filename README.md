# Milad Command 0.2.0

A standalone desktop widget and mobile companion for [Milad Portal](https://github.com/miladmrsaadat/milad-portal). Development preview. Read [the Persian guide](GUIDE-FA.md) and [connector contract](BRIDGE.md).

![Persian desktop](docs/screens/new-rtl.png)

## Desktop and browser

Use Node 24, npm and Python 3.10+. Install with `npm ci`, then run `npm run build`. Serve the widget alone with `python -m http.server 4173 --bind 127.0.0.1 --directory dist`. Open http://127.0.0.1:4173/ in a current Chromium browser. Install from the browser menu for offline use after the initial cache finishes. Use the same origin and browser profile each time. For a single-file HTML build, run `node tests/portable.mjs` after building. Serve it over loopback. The standalone file has no service worker.

Use a separate, clean copy of milad-portal at commit 5fbb09ff3801ac406e06293a040ddc73ef7da162. Keep project data backed up. Run `python bridge/start.py /path/to/milad-portal/multi-file` from this checkout. See BRIDGE.md before pairing. No portal repository change or GitHub token is required. The local delivery ZIP includes the matching portal runtime and a Windows launcher. If another local server is on 8765 or 4173, the launcher stops. Do not start a second portal profile for the same data.

Windows 10/11 x64 requires WebView2. Keep the loader shipped with the cross-build beside the EXE. The EXE is unsigned. Use Ctrl+Alt+M to hide/show the widget if the shortcut is available, or use the tray menu. Ctrl+K searches while focused. Escape closes the active panel. Native file shortcuts select a file in Explorer. Directory shortcuts open Explorer. Browser shortcuts need the File System Access API and only preview supported media. Cover photos up to 8 MiB can be PNG, JPEG, WebP, GIF or AVIF subject to decoder support. They remain local, including original metadata. Removing a shortcut leaves the target intact.

Rebuild on Windows with the standard Tauri 2 prerequisites, Rust stable, MSVC and Windows SDK. Run `npm run tauri dev` or `npm run tauri build`. Linux cross-build used MinGW-w64 and `cargo build --locked --release --features custom-protocol --target x86_64-pc-windows-gnu --manifest-path src-tauri/Cargo.toml` after the web build. MSIs, NSIS installation, signing, multi-monitor recovery, GPU/window behavior and runtime profiling need real Windows testing.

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

SQLite and browser storage are local and unencrypted. Never enter secrets in captures. With the app closed, back up %LOCALAPPDATA%/com.miladsaadat.command/ before changing versions. No network sync runs until pairing and explicit requests. No automated spending or approval, account access, live Suno library, provider usage polling, studio production engines, native vacuum distortion, independent native panels, system inventory, voice input, feed polling or production deployment is included.
