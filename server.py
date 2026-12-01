"""Local development server for KotobaFlow with Jisho dictionary proxy."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, quote
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
import json
import mimetypes
import os

PORT = int(os.environ.get("PORT", "8080"))
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
WWW_DIR = os.path.join(ROOT_DIR, "www")
TTS_CACHE = {}

# Ensure clean MIME types on Windows
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")


class KotobaHandler(SimpleHTTPRequestHandler):
    """Serves static files from www/ and proxies /api/jisho."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WWW_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/jisho":
            self._handle_jisho(parsed)
            return
        if parsed.path == "/api/tts":
            self._handle_tts(parsed)
            return
        super().do_GET()

    def _send_json(self, status_code: int, payload: bytes):
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(payload)

    def _handle_jisho(self, parsed):
        params = parse_qs(parsed.query)
        keyword = (params.get("keyword") or [""])[0].strip()
        if not keyword:
            self._send_json(400, json.dumps({"error": "Missing keyword"}).encode("utf-8"))
            return

        target_url = f"https://jisho.org/api/v1/search/words?keyword={quote(keyword)}"
        req = Request(
            target_url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) KotobaFlow/1.0",
                "Accept": "application/json",
            },
        )
        try:
            with urlopen(req, timeout=8) as resp:
                body = resp.read()
                self._send_json(200, body)
        except (HTTPError, URLError, TimeoutError, OSError) as exc:
            self._send_json(
                502,
                json.dumps({"error": "Dictionary service unreachable", "detail": str(exc)}).encode("utf-8"),
            )

    def _handle_tts(self, parsed):
        params = parse_qs(parsed.query)
        text = (params.get("text") or [""])[0].strip()
        if not text:
            self._send_json(400, json.dumps({"error": "Missing text"}).encode("utf-8"))
            return

        if text in TTS_CACHE:
            audio_bytes = TTS_CACHE[text]
            self.send_response(200)
            self.send_header("Content-Type", "audio/mpeg")
            self.send_header("Content-Length", str(len(audio_bytes)))
            self.send_header("Accept-Ranges", "none")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(audio_bytes)
            return

        target_url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q={quote(text)}"
        req = Request(
            target_url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) KotobaFlow/1.0",
            },
        )
        try:
            with urlopen(req, timeout=8) as resp:
                audio_bytes = resp.read()
                if len(TTS_CACHE) >= 300:
                    TTS_CACHE.clear()
                TTS_CACHE[text] = audio_bytes
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Content-Length", str(len(audio_bytes)))
                self.send_header("Accept-Ranges", "none")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(audio_bytes)
        except (HTTPError, URLError, TimeoutError, OSError) as exc:
            self._send_json(
                502,
                json.dumps({"error": "TTS service unreachable", "detail": str(exc)}).encode("utf-8"),
            )


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), KotobaHandler)
    print(f"KotobaFlow running at http://localhost:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down KotobaFlow server.")
        server.server_close()
