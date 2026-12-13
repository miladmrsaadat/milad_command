"""Start the local portal adapter and web widget. No network downloads."""

import os
import sys
import time
import webbrowser
import subprocess
from pathlib import Path
from urllib.request import urlopen
from contextlib import ExitStack

base = Path(__file__).resolve().parent
portal = (
    Path(sys.argv[1]) if len(sys.argv) > 1 else base.parent / "Portal" / "multi-file"
)
web = base.parent / "dist"
native = os.getenv("MC_NATIVE")=="1"
exe = base.parent / "Windows" / "milad-command.exe"
if native and not exe.is_file():
    sys.exit("Missing portable app. Extract the full Windows kit before starting.")
if not (portal / "index.html").is_file() or not (web / "index.html").is_file():
    sys.exit("Missing portal or widget build. See README.md.")
with ExitStack() as closer:
    services = [
        ([str(base / "serve.py"), str(portal)], "http://127.0.0.1:8765/"),
        (
            [
                "-m",
                "http.server",
                "4173",
                "--bind",
                "127.0.0.1",
                "--directory",
                str(web),
            ],
            "http://127.0.0.1:4173/",
        ),
    ]
    for args, url in (services[:1] if native else services):
        proc = subprocess.Popen([sys.executable, *args])
        closer.callback(proc.terminate)
        for _ in range(50):
            time.sleep(0.1)
            if proc.poll() is not None:
                sys.exit(
                    "Startup failed. Check the portal revision and port availability."
                )
            try:
                with urlopen(url, timeout=0.5) as response:
                    response.read(64)
                break
            except OSError:
                continue
        else:
            sys.exit("Local service did not start.")
        time.sleep(0.3)
        if proc.poll() is not None:
            sys.exit("Port already in use.")
    if not os.getenv("MC_NO_BROWSER"):
        webbrowser.open("http://127.0.0.1:8765/#/inbox")
        if native:
            subprocess.Popen([str(exe)], cwd=exe.parent)
        else:
            webbrowser.open("http://127.0.0.1:4173/")
    print("Keep this terminal open. Ctrl+C to stop.", flush=True)
    try:
        while True:
            time.sleep(2)
    except KeyboardInterrupt:
        pass
