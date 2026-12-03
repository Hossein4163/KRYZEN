import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, MagicMock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import bots


class BotsModuleTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.workspace = Path(self.temp_dir.name)
        self.bots_file = self.workspace / "bots.json"
        self.patcher = patch.object(bots, "_bots_file", return_value=self.bots_file)
        self.patcher.start()

    def tearDown(self):
        self.patcher.stop()
        self.temp_dir.cleanup()

    def test_default_bots_initialization(self):
        loaded = bots.list_bots()
        self.assertGreaterEqual(len(loaded), 6)
        ids = [b["id"] for b in loaded]
        self.assertIn("devpilot-orchestrator", ids)
        self.assertIn("fullstack-builder", ids)
        self.assertIn("ui-vibe-designer", ids)
        self.assertIn("qa-verifier", ids)
        self.assertIn("security-devops", ids)
        self.assertIn("growth-seo", ids)

    def test_save_and_get_bot(self):
        new_bot = {
            "id": "custom-agent",
            "name": "Custom Agent",
            "role": "API Tester",
            "model": "agy/gemini-4-hydrogen-medium",
            "color": "green",
            "instructions": "Test instructions",
            "memory_scope": "isolated",
            "thinking_level": "medium",
        }
        res = bots.save_bot(new_bot)
        self.assertTrue(res.get("ok"))

        retrieved = bots.get_bot("custom-agent")
        self.assertEqual(retrieved["name"], "Custom Agent")
        self.assertEqual(retrieved["role"], "API Tester")
        self.assertEqual(retrieved["model"], "agy/gemini-4-hydrogen-medium")

    def test_delete_bot(self):
        new_bot = {
            "id": "to-delete",
            "name": "Deletable Agent",
            "role": "Temporary",
            "model": "agy/gemini-4-hydrogen-medium",
            "is_default": False,
        }
        bots.save_bot(new_bot)
        del_res = bots.delete_bot("to-delete")
        self.assertTrue(del_res.get("ok"))

        with self.assertRaises(ValueError):
            bots.get_bot("to-delete")

    def test_cannot_delete_default_bot(self):
        with self.assertRaises(ValueError):
            bots.delete_bot("devpilot-orchestrator")

    def test_add_routine(self):
        routine_data = {
            "id": "test-routine",
            "title": "Nightly Build Verification",
            "schedule": "0 0 * * *",
            "prompt": "Run full test suite",
        }
        res = bots.add_or_update_routine("fullstack-builder", routine_data)
        self.assertTrue(res.get("ok"))

        builder = bots.get_bot("fullstack-builder")
        routine_ids = [r["id"] for r in builder.get("routines", [])]
        self.assertIn("test-routine", routine_ids)

    def test_run_bot_invokes_agy(self):
        fake_bridge = MagicMock(return_value={"id": "job-123", "running": True})
        with patch("codetools.agy", return_value={"id": "job-123", "running": True}) as mock_agy:
            res = bots.run_bot(fake_bridge, "fullstack-builder", "Build new auth module", "my-slug")
            self.assertTrue(mock_agy.called)
            self.assertEqual(res.get("id"), "job-123")
            self.assertEqual(res.get("bot_id"), "fullstack-builder")

    def test_run_bot_success_error_and_kwargs(self):
        """Verify run_bot sets ok properly on job_id vs bridge error and forwards bot_id/agent kwargs.

        @returns: None.
        """
        fake_bridge = MagicMock()
        with patch("codetools.agy", return_value={"job_id": "job-456"}) as mock_agy:
            res = bots.run_bot(fake_bridge, "fullstack-builder", "Implement endpoint", slug="")
            self.assertTrue(res["ok"])
            self.assertEqual(res["job_id"], "job-456")
            self.assertEqual(res["id"], "job-456")
            self.assertEqual(res["bot_id"], "fullstack-builder")
            self.assertEqual(res["bot_name"], "Full-Stack Engineer")
            _, kwargs = mock_agy.call_args
            self.assertEqual(kwargs["slug"], "")
            self.assertEqual(kwargs["bot_id"], "fullstack-builder")
            self.assertEqual(kwargs["agent"], "Full-Stack Engineer")

        with patch("codetools.agy", return_value={"error": "bridge unavailable"}):
            err_res = bots.run_bot(fake_bridge, "fullstack-builder", "Implement endpoint", slug="")
            self.assertFalse(err_res["ok"])
            self.assertEqual(err_res["error"], "bridge unavailable")
            self.assertEqual(err_res["bot_id"], "fullstack-builder")

        with patch("codetools.agy", return_value={"job_id": "job-err", "error": "timeout"}):
            mixed_res = bots.run_bot(fake_bridge, "fullstack-builder", "Implement endpoint", slug="")
            self.assertFalse(mixed_res["ok"])

    def test_codetools_agy_empty_slug_fallback(self):
        """Verify codetools.agy and run_bot work cleanly with empty slug using WORKSPACE.

        @returns: None.
        """
        import codetools
        captured = {}

        def fake_bridge(path, body):
            captured["path"] = path
            captured["body"] = body
            return {"job_id": "job-empty-slug"}

        res = bots.run_bot(fake_bridge, "fullstack-builder", "Inspect workspace", slug="")
        self.assertTrue(res["ok"])
        self.assertEqual(res["job_id"], "job-empty-slug")
        self.assertEqual(captured["path"], "/agy")
        self.assertEqual(captured["body"]["cwd"], codetools.WORKSPACE)
        self.assertEqual(captured["body"]["bot_id"], "fullstack-builder")
        self.assertEqual(captured["body"]["agent"], "Full-Stack Engineer")

    def test_routine_add_run_delete_lifecycle(self):
        """Verify full add_or_update_routine, run_routine, and delete_routine round-trip lifecycle.

        @returns: None.
        """
        created = bots.add_or_update_routine(
            "fullstack-builder",
            {
                "id": "rt-cycle",
                "title": "Cycle Check",
                "schedule": "0 * * * *",
                "prompt": "Check build health",
            },
        )
        self.assertTrue(created["ok"])

        updated = bots.add_or_update_routine(
            "fullstack-builder",
            {
                "id": "rt-cycle",
                "title": "Cycle Check v2",
                "schedule": "0 * * * *",
                "prompt": "Check build health thoroughly",
            },
        )
        self.assertTrue(updated["ok"])
        routines = [r for r in bots.get_bot("fullstack-builder")["routines"] if r["id"] == "rt-cycle"]
        self.assertEqual(len(routines), 1)
        self.assertEqual(routines[0]["title"], "Cycle Check v2")

        fake_bridge = MagicMock()
        with patch("codetools.agy", return_value={"job_id": "job-rt-1"}) as mock_agy:
            run_res = bots.run_routine(fake_bridge, "fullstack-builder", "rt-cycle", slug="")
            self.assertTrue(run_res["ok"])
            self.assertEqual(run_res["job_id"], "job-rt-1")
            self.assertEqual(run_res["routine_id"], "rt-cycle")
            self.assertEqual(run_res["routine_title"], "Cycle Check v2")
            self.assertIn("Check build health thoroughly", mock_agy.call_args.kwargs["prompt"])

        refreshed = next(r for r in bots.get_bot("fullstack-builder")["routines"] if r["id"] == "rt-cycle")
        self.assertIsNotNone(refreshed["last_run"])

        deleted = bots.delete_routine("fullstack-builder", "rt-cycle")
        self.assertTrue(deleted["ok"])
        self.assertEqual(deleted["deleted_routine"], "rt-cycle")
        self.assertNotIn("rt-cycle", [r["id"] for r in bots.get_bot("fullstack-builder")["routines"]])

        with self.assertRaises(ValueError):
            bots.delete_routine("fullstack-builder", "rt-cycle")

    def test_get_bot_computer_diagnostics_and_job_filtering(self):
        """Verify get_bot_computer returns sandbox, browser, cwd, memory_scope, and filtered recent_jobs.

        @returns: None.
        """
        import codetools

        def fake_bridge(path, body):
            if path == "/jobs/list":
                return {
                    "jobs": [
                        {"id": "j1", "bot_id": "fullstack-builder", "started": 100, "running": False},
                        {"id": "j2", "agent": "Full-Stack Engineer", "started": 200, "running": True},
                        {"id": "j3", "bot_id": "qa-verifier", "agent": "QA & E2E Verifier", "started": 300, "running": True},
                    ]
                }
            if path == "/browser/status":
                return {"active_engine": "obscura", "obscura": {"available": True}}
            return {}

        diag = bots.get_bot_computer(fake_bridge, "fullstack-builder", slug="")
        self.assertTrue(diag["ok"])
        self.assertEqual(diag["bot_id"], "fullstack-builder")
        self.assertEqual(diag["status"], "running")
        self.assertEqual(diag["cwd"], codetools.WORKSPACE)
        self.assertEqual(diag["memory_scope"], "isolated")
        self.assertEqual(diag["sandbox"]["type"], "bubblewrap")
        self.assertTrue(diag["sandbox"]["isolated"])
        self.assertIn("bwrap_available", diag["sandbox"])
        self.assertTrue(diag["browser"]["available"])
        self.assertEqual(diag["browser"]["engine"], "obscura")
        self.assertEqual([j["id"] for j in diag["recent_jobs"]], ["j2", "j1"])


class BotsHttpServerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.bots_file = self.root / "bots.json"
        
        import server
        self.server = server
        self.patches = [
            patch.object(bots, "_bots_file", return_value=self.bots_file),
            patch.object(server.Handler, "log_message", lambda *a: None),
        ]
        for p in self.patches:
            p.start()

        self.http = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        self.port_patch = patch.object(server, "PORT", self.http.server_port)
        self.port_patch.start()
        import threading
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.http.server_port}"

    def tearDown(self):
        self.http.shutdown()
        self.http.server_close()
        self.thread.join(2)
        self.port_patch.stop()
        for p in reversed(self.patches):
            p.stop()
        self.temp.cleanup()

    def test_get_bots_api(self):
        import urllib.request
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        req = urllib.request.Request(f"{self.base}/api/bots", headers={"Host": f"127.0.0.1:{self.http.server_port}", "X-Jarvis": "1"})
        with opener.open(req) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())
            self.assertTrue(data.get("ok"))
            self.assertGreaterEqual(len(data.get("bots", [])), 6)

    def test_post_save_and_run_bot_api(self):
        import urllib.request
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

        # Test POST /api/bots/save
        new_bot = {
            "id": "qa-api-tester",
            "name": "QA API Tester",
            "role": "API Verification",
            "model": "agy/gemini-4-hydrogen-medium",
            "color": "green",
            "instructions": "Test APIs with rigor",
            "memory_scope": "isolated",
            "thinking_level": "high",
        }
        req = urllib.request.Request(
            f"{self.base}/api/bots/save",
            data=json.dumps(new_bot).encode(),
            headers={"Host": f"127.0.0.1:{self.http.server_port}", "X-Jarvis": "1", "Content-Type": "application/json"}
        )
        with opener.open(req) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())
            self.assertTrue(data.get("ok"))
            self.assertEqual(data["bot"]["id"], "qa-api-tester")

        # Test GET /api/bots/computer
        req_comp = urllib.request.Request(
            f"{self.base}/api/bots/computer?id=qa-api-tester",
            headers={"Host": f"127.0.0.1:{self.http.server_port}", "X-Jarvis": "1"}
        )
        with opener.open(req_comp) as resp:
            self.assertEqual(resp.status, 200)
            cdata = json.loads(resp.read().decode())
            self.assertTrue(cdata.get("ok"))
            self.assertEqual(cdata["bot_id"], "qa-api-tester")

        # Test POST /api/bots/run with agy mock
        with patch("codetools.agy", return_value={"id": "job-qa-1", "running": True}):
            req_run = urllib.request.Request(
                f"{self.base}/api/bots/run",
                data=json.dumps({"id": "qa-api-tester", "prompt": "Verify health endpoint", "mode": "auto"}).encode(),
                headers={"Host": f"127.0.0.1:{self.http.server_port}", "X-Jarvis": "1", "Content-Type": "application/json"}
            )
            with opener.open(req_run) as resp:
                self.assertEqual(resp.status, 200)
                rdata = json.loads(resp.read().decode())
                self.assertEqual(rdata.get("id"), "job-qa-1")
                self.assertEqual(rdata.get("bot_id"), "qa-api-tester")


if __name__ == "__main__":
    unittest.main()
