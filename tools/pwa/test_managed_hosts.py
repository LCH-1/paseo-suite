import importlib.util
import io
import json
import socket
import struct
import threading
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch


spec = importlib.util.spec_from_file_location("managed_hosts", Path(__file__).with_name("managed-hosts.py"))
managed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(managed)
ORIGIN = "https://example.tailnet.ts.net:8445"
DEVICE = {"stableId": "n-test", "userId": "42"}
HOST = {"label": "Test", "offer": {
    "v": 2, "serverId": "srv-test", "daemonPublicKeyB64": "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=",
    "relay": {"endpoint": "relay.invalid:443", "useTls": True},
}}
REPLY = json.dumps({"hosts": [HOST]}).encode()
IDENTITY = {"Node": {"StableID": "n-test", "User": 42}, "UserProfile": {"ID": 42}}


class ProvisionTests(unittest.TestCase):
    def response(self, *, method="POST", path="/", origin=ORIGIN, overrides=None, body=b"{}", identity=IDENTITY):
        headers = {
            "Origin": origin, "X-Paseo-Managed": "1", "X-Forwarded-Host": origin[8:],
            "X-Forwarded-Proto": "https", "Content-Type": "application/json",
            "X-Forwarded-For": "100.64.10.20", "Content-Length": str(len(body)),
        }
        headers.update(overrides or {})
        msg = f"{method} {path} HTTP/1.0\r\n"
        msg += "".join(f"{name}: {val}\r\n" for name, val in headers.items() if val is not None)
        server = SimpleNamespace(config=(origin, {("n-test", "42")}, REPLY))
        client, backend = socket.socketpair()
        with client, backend, patch.object(managed, "whois", return_value=identity) as lookup:
            client.sendall(msg.encode() + b"\r\n" + body)
            client.shutdown(socket.SHUT_WR)
            with redirect_stdout(io.StringIO()) as log:
                managed.Handler(backend, None, server)
            backend.close()
            result = b""
            while data := client.recv(4096):
                result += data
            return result, lookup.call_count, log.getvalue()

    def test_request(self):
        result, lookups, log = self.response()
        self.assertIn(b" 200 ", result.splitlines()[0])
        self.assertEqual(json.loads(result.split(b"\r\n\r\n", 1)[1]), {"hosts": [HOST]})
        self.assertIn(b"Cache-Control: private, no-store", result)
        self.assertEqual(lookups, 1)
        self.assertEqual(log.strip(), "Managed hosts served")

    def test_custom_origin_keeps_the_existing_device_and_origin_checks(self):
        result, lookups, _ = self.response(origin=managed.CUSTOM_ORIGIN)
        self.assertIn(b" 200 ", result.splitlines()[0])
        self.assertEqual(lookups, 1)
        result, lookups, _ = self.response(origin=managed.CUSTOM_ORIGIN, overrides={"Origin": ORIGIN})
        self.assertIn(b" 403 ", result.splitlines()[0])
        self.assertEqual(lookups, 0)
        result, _, _ = self.response(origin=managed.CUSTOM_ORIGIN, identity={})
        self.assertIn(b" 403 ", result.splitlines()[0])

    def test_read_and_preflight_methods_return_method_not_allowed_without_data(self):
        for method in ["GET", "HEAD", "OPTIONS"]:
            with self.subTest(method=method):
                result, lookups, log = self.response(method=method, body=b"")
                headers, body = result.split(b"\r\n\r\n", 1)
                self.assertIn(b" 405 ", headers.splitlines()[0])
                self.assertIn(b"Allow: POST", headers.splitlines())
                self.assertIn(b"Cache-Control: private, no-store", headers.splitlines())
                self.assertEqual(body, b"")
                self.assertEqual(lookups, 0)
                self.assertEqual(log, "")

    def test_checks_origin_role_marker_and_body_before_lookup(self):
        for change in [
            {"overrides": {"Origin": "https://elsewhere.invalid"}},
            {"overrides": {"X-Forwarded-Host": "elsewhere.invalid"}},
            {"overrides": {"X-Forwarded-For": "100.64.10.20, 100.65.0.1"}},
            {"overrides": {"X-Paseo-Managed": None}}, {"overrides": {"X-Forwarded-Proto": "http"}},
            {"overrides": {"Tailscale-Funnel-Request": "?1"}}, {"path": "/other"},
            {"overrides": {"Transfer-Encoding": "chunked"}}, {"overrides": {"Content-Type": "text/plain"}},
            {"body": b"null"}, {"body": b"[]"},
        ]:
            with self.subTest(change=change):
                result, lookups, log = self.response(**change)
                self.assertNotIn(b" 200 ", result.splitlines()[0])
                self.assertNotIn(HOST["offer"]["daemonPublicKeyB64"].encode(), result)
                self.assertEqual(lookups, 0)
                self.assertEqual(log, "")

    def test_other_device_owner_or_tag_fails_closed(self):
        for identity in [
            {"Node": {"StableID": "n-other", "User": 42}, "UserProfile": {"ID": 42}},
            {"Node": {"StableID": "n-test", "User": 99}, "UserProfile": {"ID": 99}},
            {"Node": {"StableID": "n-test", "User": 99}, "UserProfile": {"ID": 42}},
            {"Node": {**IDENTITY["Node"], "Tags": ["tag:other"]}, "UserProfile": {"ID": 42}},
            {},
        ]:
            result, _, log = self.response(identity=identity)
            self.assertIn(b" 403 ", result.splitlines()[0])
            self.assertEqual(log, "")

    def test_exact_files_disallow_extra_secret_material_and_duplicate_ids(self):
        with TemporaryDirectory() as temp:
            conf = Path(temp) / "test.json"
            for hosts in [[HOST], [{**HOST, "secret": "dummy"}], [HOST, HOST]]:
                conf.write_text(json.dumps({"origin": ORIGIN, "devices": [DEVICE], "hosts": hosts}))
                if hosts == [HOST]:
                    self.assertEqual(managed.read_config(conf)[1], {("n-test", "42")})
                else:
                    with self.assertRaises(ValueError):
                        managed.read_config(conf)

    def test_socket_reactivates_after_idle_and_drains_queued_requests(self):
        # The test retains the original listener exactly as systemd does. Only
        # the duplicate owned by each generation closes when its idle timer fires.
        with socket.create_server(("127.0.0.1", 0)) as retained:
            def queued():
                connection = socket.create_connection(retained.getsockname(), timeout=3)
                connection.sendall(
                    b"POST / HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n"
                    b"Content-Length: 2\r\n\r\n{}"
                )
                return connection

            def read_status(connection):
                with connection.makefile("rb") as stream:
                    self.assertIn(b" 403 ", stream.readline())
                    stream.read()

            for generation in range(2):
                # Queue a request before activation. The second generation must
                # accept it even though the previous server has already exited.
                with queued() as first, retained.dup() as owned:
                    config = (ORIGIN, set(), b"{}")
                    with managed.ManagedServer(owned, config) as server:
                        server.timeout = 0.3
                        with patch.object(server, "verify_request", return_value=True):
                            thread = threading.Thread(target=server.serve_until_idle, daemon=True)
                            thread.start()
                            read_status(first)
                            with queued() as second:
                                read_status(second)
                            thread.join(timeout=3)
                            self.assertFalse(thread.is_alive(), f"generation {generation} stayed resident")
                            self.assertTrue(server.idle)

    def test_reject_nonroot_peer_even_with_local_access_to_socket(self):
        with patch.object(socket, "SO_PEERCRED", 17, create=True):
            for proxy_uid in (0, 101):
                server = managed.ManagedServer(Mock(), None, proxy_uid)
                for uid in (0, 101, 1000, 65534):
                    peer = Mock()
                    peer.getsockopt.return_value = struct.pack("3i", 100, uid, uid)
                    self.assertEqual(server.verify_request(peer, None), uid == proxy_uid)


if __name__ == "__main__":
    unittest.main()
