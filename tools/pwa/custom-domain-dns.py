"""Update only the Paseo hostname in the existing tailnet DNS configuration."""

import argparse
import http.client
import ipaddress
import json
import subprocess
from pathlib import Path
from urllib.parse import quote, urlencode

DOMAIN = "paseo.ade.ee"
CREDENTIAL = Path("/etc/immich/tailscale-dns.json")


def api(method, path, body=None, headers=None):
    connection = http.client.HTTPSConnection("api.tailscale.com", timeout=12)
    try:
        connection.request(method, path, body=body, headers=headers or {})
        with connection.getresponse() as response:
            if response.status != 200:
                raise RuntimeError(f"Tailscale DNS API {method} returned {response.status}")
            return json.load(response)
    finally:
        connection.close()


def update(action, address):
    nameserver = str(ipaddress.IPv4Address(address))
    status = json.loads(subprocess.check_output(["tailscale", "status", "--json"], timeout=6))
    if status["BackendState"] != "Running" or nameserver not in status["TailscaleIPs"]:
        raise RuntimeError("The nameserver is not a running local Tailscale address")
    info = CREDENTIAL.stat()
    if info.st_uid != 0 or info.st_mode & 0o077:
        raise RuntimeError("The existing Tailscale DNS credential must be root-only")
    credential = json.loads(CREDENTIAL.read_text())
    token = api(
        "POST", "/api/v2/oauth/token",
        urlencode({
            "client_id": credential["client_id"],
            "client_secret": credential["client_secret"],
            "grant_type": "client_credentials",
            "scope": "dns",
        }),
        {"Content-Type": "application/x-www-form-urlencoded"},
    )["access_token"]
    path = "/api/v2/tailnet/" + quote(status["CurrentTailnet"]["StableID"], safe="") + "/dns/split-dns"
    headers = {"Authorization": "Bearer " + token, "Content-Type": "application/json"}
    routes = api("GET", path, headers=headers)
    current = routes.get(DOMAIN)
    if current not in (None, [nameserver]):
        raise RuntimeError("Paseo already has a different private DNS route")
    expected = None if action == "remove" else [nameserver]
    if current != expected:
        updated = api("PATCH", path, json.dumps({DOMAIN: expected}), headers)
        if updated.get(DOMAIN) != expected:
            raise RuntimeError("Tailscale DNS did not confirm the expected route")
    print("Paseo private DNS route confirmed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("publish", "remove"))
    parser.add_argument("nameserver")
    args = parser.parse_args()
    update(args.action, args.nameserver)
