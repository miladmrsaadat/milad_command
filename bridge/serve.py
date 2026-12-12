"""Loopback-only Milad Portal connector. Python 3.10+ standard library."""

import argparse, hashlib, hmac, json, mimetypes, secrets, threading, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

HERE = Path(__file__).parent
ORIGIN = "http://127.0.0.1:8765"
CLIENTS = {
    "https://appassets.androidplatform.net",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
    "http://tauri.localhost",
    "https://tauri.localhost",
}
PINNED = {
    "index.html": "92d549f30203aa94ad6cd62f7d39f57504c1a7d5c347e40099febc5920aec57d",
    "assets/js/app.js": "1543fe5814889a999cbfe23c49cffaee27bef0c6acb572c9d12bba21b79f70d3",
    "assets/js/agents.js": "493db161851b6993ef3b14ec89e1c3b3f26cec7209007da7afeb1cb04c314436",
    "assets/js/extras.js": "d4cd2ff576aac9f2ca0032b84ab276a1c188cbba6b8b52253f7de269e56e0329",
}
key = secrets.token_urlsafe(18)
mutex = threading.Lock()
pending = {}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, data=None, mime="application/json"):
        raw = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(status)
        origin = self.headers.get("Origin")
        if origin in CLIENTS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header(
                "Access-Control-Allow-Headers", "Authorization,Content-Type"
            )
            self.send_header("Access-Control-Allow-Methods", "POST,OPTIONS")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.reply(200)

    def do_GET(self):
        if self.headers.get("Host") != "127.0.0.1:8765":
            return self.reply(403)
        name = urlsplit(self.path).path[1:] or "index.html"
        if name == "command-v1.js":
            return self.reply(
                200, (HERE / "portal.js").read_bytes(), "application/javascript"
            )
        if name == "index.html":
            page = (root / name).read_text("utf8")
            page = page.rsplit("<!--PWA-->", 1)[0].replace(
                "delete failed[k]; return;", "delete failed[k]; return true;"
            )
            page = page.replace("assets/js/extras.js", "command-extras.js")
            return self.reply(
                200,
                (
                    page + '<script src="/command-v1.js"></script></body></html>'
                ).encode(),
                "text/html; charset=utf-8",
            )
        if name == "command-extras.js":
            original = (root / "assets/js/extras.js").read_text("utf8")
            code = original.replace(
                "return { data: () => D,",
                (HERE / "inbox.js").read_text("utf8")
                + "\n return { acceptCommand, data: () => D,",
            )
            return self.reply(200, code.encode(), "application/javascript")
        path = (root / name).resolve()
        if (
            not (
                name.startswith("assets/") or name in ("manifest.webmanifest", "sw.js")
            )
            or not path.is_relative_to(root)
            or not path.is_file()
        ):
            return self.reply(404)
        return self.reply(
            200,
            path.read_bytes(),
            mimetypes.guess_type(name)[0] or "application/octet-stream",
        )

    def do_POST(self):
        if self.headers.get("Host") != "127.0.0.1:8765" or not hmac.compare_digest(
            self.headers.get("Authorization", "").encode(), ("Bearer " + key).encode()
        ):
            return self.reply(401)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= 1000000:
                return self.reply(413)
            body = json.loads(self.rfile.read(n))
            if not isinstance(body, dict):
                raise ValueError()
        except ValueError:
            return self.reply(400)
        origin = self.headers.get("Origin")
        if origin == ORIGIN and self.path == "/v1/poll":
            with mutex:
                request = pending.get(str(body.get("ticket")))
                if request and not request["event"].is_set():
                    request["reply"] = body
                    request["event"].set()
                for item in pending.values():
                    if not item["sent"]:
                        item["sent"] = True
                        return self.reply(200, item["packet"])
            return self.reply(200, {})
        if origin not in CLIENTS or self.path not in ("/v1/snapshot", "/v1/capture"):
            return self.reply(403)
        ticket = secrets.token_hex(16)
        item = {
            "event": threading.Event(),
            "sent": False,
            "packet": {"ticket": ticket, "route": self.path, "body": body},
        }
        with mutex:
            if len(pending) >= 8:
                return self.reply(429)
            pending[ticket] = item
        item["event"].wait(7)
        with mutex:
            pending.pop(ticket, None)
        result = item.get("reply", {})
        self.reply(
            200 if result.get("ok") else 409 if result else 503, result.get("data")
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("multi_file", type=Path)
    root = parser.parse_args().multi_file.resolve()
    for name, digest in PINNED.items():
        if (
            hashlib.sha256(
                (root / name).read_bytes().replace(b"\r\n", b"\n")
            ).hexdigest()
            != digest
        ):
            raise SystemExit("Unsupported portal revision: " + name)
    server = ThreadingHTTPServer(("127.0.0.1", 8765), Handler)
    print(ORIGIN + "/#/inbox", flush=True)
    print("Session code:", key, flush=True)
    server.serve_forever()
