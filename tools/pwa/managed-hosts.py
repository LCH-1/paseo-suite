"""Private, socket-activated provisioning endpoint behind Tailscale Serve on Linux."""

import argparse
import base64
import http.server
import ipaddress
import json
import os
import re
import socket
import socketserver
import struct
import subprocess
from pathlib import Path

CUSTOM_ORIGIN = "https://paseo.ade.ee"


def read_config(path):
    config = json.loads(Path(path).read_text(encoding="utf-8"))
    if set(config) != {"origin", "devices", "hosts"} or not re.fullmatch(
        r"https://[a-z0-9.-]+\.ts\.net:(8444|8445)", config["origin"]
    ):
        raise ValueError("invalid managed origin")
    if not isinstance(config["devices"], list) or not config["devices"]:
        raise ValueError("empty device allowlist")
    devices = set()
    for peer in config["devices"]:
        if set(peer) != {"stableId", "userId"} or not (
            re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", peer["stableId"])
            and re.fullmatch(r"[1-9][0-9]*", peer["userId"])
        ):
            raise ValueError("invalid device")
        devices.add((peer["stableId"], peer["userId"]))
    hosts = config["hosts"]
    if not isinstance(hosts, list) or not (1 <= len(hosts) <= 128):
        raise ValueError("invalid hosts")
    ids = set()
    for host in hosts:
        if set(host) != {"label", "offer"} or not isinstance(host["label"], str) or not host["label"].strip():
            raise ValueError("invalid label")
        offer = host["offer"]
        if set(offer) != {"v", "serverId", "daemonPublicKeyB64", "relay"} or offer["v"] != 2:
            raise ValueError("invalid offer")
        if not isinstance(offer["serverId"], str) or not offer["serverId"] or offer["serverId"] in ids:
            raise ValueError("invalid server ID")
        ids.add(offer["serverId"])
        if len(base64.b64decode(offer["daemonPublicKeyB64"], validate=True)) != 32:
            raise ValueError("invalid public key")
        relay = offer["relay"]
        if (set(relay) - {"endpoint", "useTls"} or not isinstance(relay.get("endpoint"), str)
                or not relay["endpoint"] or relay.get("useTls", True) is not True):
            raise ValueError("invalid relay")
    return config["origin"], devices, json.dumps({"hosts": hosts}, ensure_ascii=False).encode()


def whois(address):
    result = subprocess.run(
        ["/usr/bin/tailscale", "whois", "--json", address],
        capture_output=True, timeout=3, check=True,
    )
    return json.loads(result.stdout)


def authorize(address, devices):
    try:
        ip = ipaddress.ip_address(address)
        identity = whois(str(ip))
        node = identity["Node"]
        owner = str(identity["UserProfile"]["ID"])
        return (node["StableID"], owner) in devices and str(node["User"]) == owner and not node.get("Tags")
    except (KeyError, TypeError, ValueError, OSError, subprocess.SubprocessError):
        return False


class ManagedServer(socketserver.TCPServer):
    timeout = 75

    # systemd owns binding and listening; use the supplied Unix stream socket
    # directly and serve HTTP with the standard library's stream-server loop.
    def __init__(self, listener, config, proxy_uid=0):
        socketserver.BaseServer.__init__(self, listener.getsockname(), Handler)
        self.socket = listener
        self.config = config
        self.proxy_uid = proxy_uid

    def serve_until_idle(self):
        # handle_request sleeps on the systemd listener until the next connection
        # or one full idle interval. PID 1 keeps the listening fd and its backlog
        # across exit, including requests arriving as this process shuts down.
        self.idle = False
        while not self.idle:
            self.handle_request()

    def handle_timeout(self):
        self.idle = True

    def verify_request(self, request, client_address):
        # The two listeners use separate sockets. Check the UID of tailscaled or
        # the private vhost's nginx worker in addition to the socket permissions.
        _, uid, _ = struct.unpack("3i", request.getsockopt(socket.SOL_SOCKET, socket.SO_PEERCRED, 12))
        request.settimeout(5)
        return uid == self.proxy_uid

    def handle_error(self, request, client_address):
        # Never dump request headers, payloads or pairing data to the journal.
        pass


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def do_GET(self):
        self.reject(405)

    do_HEAD = do_GET
    do_OPTIONS = do_GET

    def do_POST(self):
        origin, devices, response = self.server.config
        required = {
            "X-Paseo-Managed": "1", "Origin": origin,
            "X-Forwarded-Host": origin.removeprefix("https://"), "X-Forwarded-Proto": "https",
            "Content-Type": "application/json",
        }
        # Serve strips the registered mount point before proxying.
        if self.path != "/" or any(self.headers.get_all(k) != [v] for k, v in required.items()):
            return self.reject(403)
        ips = self.headers.get_all("X-Forwarded-For") or []
        sizes = self.headers.get_all("Content-Length") or []
        if len(ips) != 1 or self.headers.get("Tailscale-Funnel-Request") is not None:
            return self.reject(403)
        if (self.headers.get("Transfer-Encoding") is not None or len(sizes) != 1
                or not re.fullmatch(r"[0-9]{1,2}", sizes[0])):
            return self.reject(400)
        try:
            if json.loads(self.rfile.read(int(sizes[0]))) != {}:
                return self.reject(400)
        except (ValueError, UnicodeError):
            return self.reject(400)
        if not authorize(ips[0], devices):
            return self.reject(403)
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)
        print("Managed hosts served", flush=True)

    def reject(self, status):
        self.send_response(status)
        if status == 405:
            self.send_header("Allow", "POST")
        self.send_header("Content-Length", "0")
        self.end_headers()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check")
    parser.add_argument("--origin")
    parser.add_argument("--custom-proxy-uid", type=int)
    args = parser.parse_args()
    if args.custom_proxy_uid is not None and args.custom_proxy_uid <= 0:
        parser.error("The custom-domain proxy must use an unprivileged UID")
    if args.check:
        origin, _, _ = read_config(args.check)
        if args.origin and origin != args.origin:
            raise ValueError("origin mismatch")
        return
    if os.environ.get("LISTEN_PID") != str(os.getpid()) or os.environ.get("LISTEN_FDS") != "1":
        raise RuntimeError("expected one systemd socket")
    config = read_config(Path(os.environ["CREDENTIALS_DIRECTORY"]) / "managed.json")
    if args.custom_proxy_uid is not None:
        config = (CUSTOM_ORIGIN, config[1], config[2])
    with socket.socket(fileno=3) as listener:
        if listener.family != socket.AF_UNIX:
            raise RuntimeError("expected Unix stream socket")
        with ManagedServer(listener, config, args.custom_proxy_uid or 0) as server:
            server.serve_until_idle()


if __name__ == "__main__":
    main()
