"""Dev-only: saves frames posted by capture.jsx into ./frames (localhost only)."""
import os, re
from http.server import BaseHTTPRequestHandler, HTTPServer
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames")
os.makedirs(OUT, exist_ok=True)
class H(BaseHTTPRequestHandler):
    def _ok(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "http://localhost:5173")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()
    def do_OPTIONS(self): self._ok()
    def do_POST(self):
        name = self.path.strip("/")
        if re.fullmatch(r"[a-z0-9-]+\.png", name):
            with open(os.path.join(OUT, name), "wb") as f:
                f.write(self.rfile.read(int(self.headers["Content-Length"])))
        self._ok()
    def log_message(self, *a): pass
HTTPServer(("127.0.0.1", 4199), H).serve_forever()
