"""The voice service's HTTP face (docs/M1_PLAN.md D410). Standard library only.

  GET  /health   200 as soon as the process answers (the state is in /status)
  GET  /status   the state, and the licence notice while it waits for the person
  POST /licence  {"version": "..."}  the person's confirmation, relayed by the API server
  POST /speak    {"voice": "sofia-it", "text": "..."}  -> audio/wav, Cache-Control: no-store

Published on 127.0.0.1 only. It has no sign-in of its own: loopback is the boundary, as for Whisper. The
API server is the one that checks the person's session.
"""
from __future__ import annotations

import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from service import BadRequest, Busy, NotReady, VoiceService

MAX_BODY = 8 * 1024


def make_handler(service: VoiceService):
    class Handler(BaseHTTPRequestHandler):
        server_version = "freeduet-voice"
        protocol_version = "HTTP/1.1"

        def log_message(self, format, *args):  # noqa: A002 - no text, no address, in the log
            return

        def _send(self, status: int, body: bytes, content_type: str) -> None:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _json(self, status: int, value: dict) -> None:
            self._send(status, json.dumps(value).encode(), "application/json")

        def _body(self):
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                length = -1
            if length < 0 or length > MAX_BODY:
                self._json(413, {"error": "too_large"})
                return None
            try:
                value = json.loads(self.rfile.read(length) or b"{}")
            except ValueError:
                self._json(400, {"error": "bad_json"})
                return None
            if not isinstance(value, dict):
                self._json(400, {"error": "bad_json"})
                return None
            return value

        def do_GET(self):
            if self.path == "/health":
                self._send(200, b"ok", "text/plain")
            elif self.path == "/status":
                self._json(200, service.status())
            else:
                self._json(404, {"error": "not_found"})

        def do_POST(self):
            if self.path not in ("/licence", "/speak"):
                self._json(404, {"error": "not_found"})
                return
            body = self._body()
            if body is None:
                return
            try:
                if self.path == "/licence":
                    service.confirm(body.get("version"))
                    self._json(200, service.status())
                else:
                    audio = service.speak(body.get("voice"), body.get("text"))
                    self._send(200, audio, "audio/wav")
            except BadRequest as error:
                self._json(400, {"error": str(error)})
            except NotReady as error:
                self._json(503, {"error": "not_ready", "state": error.state})
            except Busy:
                self._json(429, {"error": "busy"})
            except Exception:  # noqa: BLE001
                print("voice: a request failed", flush=True)
                self._json(500, {"error": "failed"})

    return Handler


def main() -> None:
    here = Path(__file__).resolve().parent
    from engine import OmniVoiceEngine
    from registry import load_registry

    registry = load_registry(here / "models.json")
    steps = os.environ.get("FREEDUET_TTS_STEPS", "").strip()
    if steps and not (steps.isdigit() and 4 <= int(steps) <= 64):
        print("voice: FREEDUET_TTS_STEPS must be a whole number from 4 to 64.", file=sys.stderr)
        sys.exit(1)
    service = VoiceService(registry, os.environ.get("VOICE_DATA_DIR", "/data"), OmniVoiceEngine(), steps=int(steps) if steps else None)
    service.start()
    port = int(os.environ.get("VOICE_PORT", "4250"))
    print(f"voice: waiting on port {port}; state {service.status()['state']}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", port), make_handler(service)).serve_forever()


if __name__ == "__main__":
    main()
