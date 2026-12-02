"""Build an owner-only managed PWA configuration from the NAS's paired hosts."""

import argparse
import json
import os
import re
import stat
import subprocess
from pathlib import Path


def read_peers(path):
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(descriptor, encoding="utf-8") as stream:
        info = os.fstat(stream.fileno())
        if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
                or info.st_mode & 0o077 or not 0 < info.st_size <= 256 * 1024):
            raise ValueError("Expected an owner-only Settings Sync peer registry")
        peers = json.load(stream)
    by_id = {peer["serverId"]: peer for peer in peers}
    if len(by_id) != len(peers):
        raise ValueError("Duplicate server identity in Settings Sync peer registry")
    return by_id


def prepare(status, device_id, selected, peers, port):
    devices = [p for p in status["Peer"].values() if p["ID"] == device_id]
    if len(devices) != 1 or devices[0].get("Tags") or not devices[0]["UserID"]:
        raise ValueError("Expected one user-owned Tailscale device with the selected stable ID")
    dns = status["Self"]["DNSName"].rstrip(".")
    if not re.fullmatch(r"[a-z0-9.-]+\.ts\.net", dns):
        raise ValueError("Invalid NAS Tailscale DNS name")
    hosts = []
    seen = set()
    for target in selected:
        server_id, _, label = target.partition("=")
        if not label.strip() or server_id in seen or server_id not in peers:
            raise ValueError("Each selected host must have one label and one paired identity")
        seen.add(server_id)
        peer = peers[server_id]
        if (peer.get("password") or peer["useTls"] is not True
                or peer["relayEndpoint"] not in ("relay.paseo.sh", "relay.paseo.sh:443")):
            raise ValueError("Host requires manual credentials or uses an unsupported relay")
        hosts.append({"label": label.strip(), "offer": {
            "v": 2, "serverId": server_id, "daemonPublicKeyB64": peer["daemonPublicKeyB64"],
            "relay": {"endpoint": "relay.paseo.sh:443", "useTls": True},
        }})
    return {"origin": f"https://{dns}:{port}", "hosts": hosts,
            "devices": [{"stableId": device_id, "userId": str(devices[0]["UserID"])}]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slot", choices=["live", "preview"])
    parser.add_argument("--device", required=True, help="Tailscale stable node ID")
    parser.add_argument("--host", action="append", required=True, metavar="SERVER_ID=LABEL")
    parser.add_argument("--registry", type=Path, default=Path.home() / ".paseo/settings-sync/relay-peers.json")
    parser.add_argument("--output", type=Path, required=True, help="New private file, preferably in tmpfs")
    args = parser.parse_args()
    status = json.loads(subprocess.check_output(["tailscale", "status", "--json"], timeout=8))
    config = prepare(status, args.device, args.host, read_peers(args.registry),
                     8444 if args.slot == "live" else 8445)
    payload = json.dumps(config, ensure_ascii=False).encode("utf-8")
    descriptor = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(descriptor, "wb") as stream:
            stream.write(payload)
    except OSError:
        args.output.unlink()
        raise
    print(f"Prepared {args.slot} configuration for {len(config['hosts'])} hosts.")


if __name__ == "__main__":
    main()
