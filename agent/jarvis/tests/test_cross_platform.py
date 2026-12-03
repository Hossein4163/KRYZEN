"""Tests for cross-platform sandboxing (macOS Seatbelt / Linux Bubblewrap) and dynamic /v1/models discovery."""
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "bridge"))

import codetools
import mesh
import pc_bridge
import runtime_settings
import server


class AgyModelDiscoveryTests(unittest.TestCase):
    """Verify Antigravity CLI output parsing and local /v1/models bridge aggregation."""

    def test_parse_agy_models_strips_ansi_and_spinner_frames(self):
        """Ensure ANSI codes and spinner carriage returns are cleaned before parsing model IDs."""
        raw = (
            "\r\x1b[36m⠋\x1b[0m Fetching available models...\r"
            "⠙ Fetching available models...\r"
            "gemini-4-neon-high             Gemini 4 Neon (High)\n"
            "claude-opus-5-5-medium         Claude Opus 5.5 (Medium)\n"
        )
        parsed = pc_bridge._parse_agy_models_output(raw)
        ids = [entry["id"] for entry in parsed]
        self.assertEqual(ids, ["agy/gemini-4-neon-high", "agy/claude-opus-5-5-medium", "agy/auto"])
        self.assertEqual(parsed[0]["label"], "Gemini 4 Neon (High)")

    def test_discover_agy_models_falls_back_when_binary_missing(self):
        """Ensure default models are returned when the agy executable cannot be found."""
        with patch.object(pc_bridge, "_AGY_MODELS_CACHE", {"ts": 0.0, "models": None}), \
                patch.object(pc_bridge.shutil, "which", return_value=None), \
                patch.object(pc_bridge, "HOME", Path("/nonexistent-home-dir")):
            models = pc_bridge.discover_agy_models(force=True)
        self.assertEqual([m["id"] for m in models], [m["id"] for m in pc_bridge.DEFAULT_AGY_MODELS])

    def test_tool_models_merges_local_v1_bridge_and_agy(self):
        """Ensure mesh.tool_models() queries localhost /v1/models and merges results cleanly."""
        class MockBridge(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path == "/v1/models":
                    payload = json.dumps({
                        "object": "list",
                        "data": [{"id": "agy/gemini-4-neon-medium", "object": "model"}]
                    }).encode()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(payload)))
                    self.end_headers()
                    self.wfile.write(payload)
                    return
                self.send_response(404)
                self.end_headers()

            def log_message(self, fmt, *args):
                pass

        srv = ThreadingHTTPServer(("127.0.0.1", 0), MockBridge)
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        self.addCleanup(srv.shutdown)
        self.addCleanup(srv.server_close)

        port = srv.server_address[1]
        with tempfile.TemporaryDirectory() as td:
            cfg_file = Path(td) / "runtime.json"
            cfg_file.write_text(json.dumps({"openai_base_url": f"http://127.0.0.1:{port}/v1"}))
            with patch.object(runtime_settings, "FILE", cfg_file), \
                    patch.object(pc_bridge, "discover_agy_models", return_value=[
                        {"id": "agy/claude-sonnet-5-5-high"},
                        {"id": "agy/auto"},
                    ]):
                models = mesh.tool_models()
        self.assertEqual(models, ["agy/gemini-4-neon-medium", "agy/claude-sonnet-5-5-high", "agy/auto"])


class CrossPlatformSandboxTests(unittest.TestCase):
    """Verify Linux Bubblewrap command generation and macOS Seatbelt profile isolation."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.project = self.root / "Demo.Project"
        self.project.mkdir()
        for module, attr, value in ((pc_bridge, "WORKSPACE", self.root),
                                    (pc_bridge, "PROTECTED", [self.root / "_DevPilot"])):
            patcher = patch.object(module, attr, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_linux_platform_uses_bwrap_argv(self):
        """Confirm Arch/Linux systems preserve the exact Bubblewrap argv layout."""
        with patch.object(pc_bridge.sys, "platform", "linux"):
            argv = pc_bridge.sandboxed(["echo", "ok"], str(self.project))
        self.assertEqual(argv[0], "bwrap")
        self.assertIn("--unshare-pid", argv)
        self.assertIn("--unshare-net", argv)
        self.assertIn(str(self.project), argv)

    def test_darwin_platform_uses_seatbelt_and_escapes_paths(self):
        """Confirm macOS uses sandbox-exec with escaped SBPL rules protecting sibling projects."""
        with patch.object(pc_bridge.sys, "platform", "darwin"):
            argv = pc_bridge.sandboxed(["echo", "ok"], str(self.project))
        self.assertEqual(argv[0], "sandbox-exec")
        self.assertEqual(argv[1], "-p")
        profile = argv[2]
        self.assertIn("(deny network*)", profile)
        self.assertIn(f'(deny file-read* (subpath "{self.root}"))', profile)
        self.assertIn(f'(allow file-read* (subpath "{self.project}"))', profile)
        self.assertEqual(pc_bridge._sbpl_escape('a\\"b'), 'a\\\\\\"b')

    @unittest.skipUnless(sys.platform == "darwin", "macOS Seatbelt execution test")
    def test_seatbelt_blocks_protected_writes_on_darwin(self):
        """Verify Seatbelt prevents writes inside PROTECTED directories while allowing project writes."""
        protected = self.root / "_DevPilot"
        protected.mkdir()
        target = protected / "secret.md"
        target.write_text("immutable")
        res = pc_bridge.h_shell({
            "cwd": str(self.project),
            "cmd": f'! touch "{target}" && touch inside_ok'
        })
        self.assertEqual(res.get("exit_code"), 0, res)
        self.assertTrue((self.project / "inside_ok").is_file())
        self.assertEqual(target.read_text(), "immutable")


class V1ModelsEndpointTests(unittest.TestCase):
    """Verify GET /v1/models on the Jarvis HTTP server."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name).resolve()
        for name, value in {"HERE": root, "SESSIONS": root, "LIVE": {}, "QUEUE": []}.items():
            p = patch.object(server, name, value)
            p.start()
            self.addCleanup(p.stop)
        self.http = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)

    def test_get_v1_models_returns_openai_list(self):
        """Ensure GET /v1/models returns status 200 and an OpenAI-style model list."""
        with patch.object(server.engine.pc_bridge, "discover_agy_models", return_value=[
            {"id": "agy/gemini-4-neon-medium", "object": "model", "owned_by": "antigravity"}
        ]), patch.object(server.mesh, "tool_models", return_value=["agy/gemini-4-neon-medium", "agy/auto"]):
            conn = http.client.HTTPConnection("127.0.0.1", self.http.server_address[1], timeout=5)
            conn.request("GET", "/v1/models")
            resp = conn.getresponse()
            body = json.loads(resp.read())
            conn.close()
        self.assertEqual(resp.status, 200)
        self.assertEqual(body["object"], "list")
        ids = [m["id"] for m in body["data"]]
        self.assertIn("agy/gemini-4-neon-medium", ids)
        self.assertIn("agy/auto", ids)

    def test_kryzen_local_hostname_allowed(self):
        """Ensure kryzen.local is accepted as a loopback host on GET /health."""
        self.assertTrue(server.is_loopback_host("kryzen.local:8780"))
        conn = http.client.HTTPConnection("127.0.0.1", self.http.server_address[1], timeout=5)
        conn.request("GET", "/health", headers={"Host": "kryzen.local:8780"})
        resp = conn.getresponse()
        body = json.loads(resp.read())
        conn.close()
        self.assertEqual(resp.status, 200)
        self.assertTrue(body.get("ok"))

    def test_ipv6_loopback_server_accepts_kryzen_local(self):
        """Ensure ThreadingHTTPServerV6 binds ::1 and serves Host: kryzen.local."""
        try:
            v6 = server.ThreadingHTTPServerV6(("::1", 0), server.Handler)
        except OSError:
            self.skipTest("IPv6 loopback unavailable in this environment")
        t = threading.Thread(target=v6.serve_forever, daemon=True)
        t.start()
        self.addCleanup(v6.server_close)
        self.addCleanup(v6.shutdown)
        conn = http.client.HTTPConnection("::1", v6.server_address[1], timeout=5)
        conn.request("GET", "/health", headers={"Host": "kryzen.local:8780"})
        resp = conn.getresponse()
        body = json.loads(resp.read())
        conn.close()
        self.assertEqual(resp.status, 200)
        self.assertTrue(body.get("ok"))


class CodeSearchFallbackTests(unittest.TestCase):
    """Verify codetools.search() pure-Python fallback when ripgrep (rg) is unavailable."""

    def test_search_fallback_reports_invalid_regex_and_finds_matches(self):
        """Ensure exit_code 127 triggers _python_search for both invalid regex and valid matches."""
        files = {
            f"{codetools.WORKSPACE}/demo/src/app.py": "def greet():\n    return 'Hello World'\n",
            f"{codetools.WORKSPACE}/demo/README.md": "Docs\n",
        }

        def fake_bridge(route, body):
            if route == "/shell":
                return {"exit_code": 127, "stdout": "", "stderr": "sh: rg: not found"}
            if route == "/fs/list":
                return {"entries": ["src/", "src/app.py", "README.md"]}
            if route == "/fs/read":
                content = files.get(body.get("path"))
                return {"content": content} if content is not None else {"error": "missing"}
            raise AssertionError(f"unexpected route: {route}")

        bad = codetools.search(fake_bridge, "demo", "[", regex=True)
        self.assertIn("regex", (bad.get("error") or "").lower())
        self.assertEqual(bad["hits"], [])

        lit = codetools.search(fake_bridge, "demo", "hello", regex=False, case=False)
        self.assertIsNone(lit["error"])
        self.assertEqual(lit["hits"], [{"file": "src/app.py", "line": 2, "text": "    return 'Hello World'"}])

        rx = codetools.search(fake_bridge, "demo", r"def\s+\w+", regex=True, glob="*.py")
        self.assertIsNone(rx["error"])
        self.assertEqual(len(rx["hits"]), 1)
        self.assertEqual(rx["hits"][0]["file"], "src/app.py")


if __name__ == "__main__":
    unittest.main()
