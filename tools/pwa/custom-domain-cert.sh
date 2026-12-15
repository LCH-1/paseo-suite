#!/usr/bin/env bash
set -euo pipefail
umask 077
domain=paseo.ade.ee
image=certbot/dns-cloudflare@sha256:34ff7178615b444b6b7d5fe5e69c760c15fa5eaf138a0e3931542c2bc28a5a54
certs=/home/ubuntu/servers/nginx/cert/paseo-domain
[[ $(id -u) == 0 ]]
action=${1:?expected staging, issue or renew}
case "$action" in staging|issue|renew) ;; *) exit 2 ;; esac

temp=$(mktemp -d)
trap 'rm -f -- "$temp/cloudflare.ini"; rmdir -- "$temp"' EXIT
python3 - "$temp/cloudflare.ini" <<'PY'
import re
import shlex
import sys
from pathlib import Path

content = Path("/home/ubuntu/servers/.env").read_text()
matches = re.findall(r"^\s*(?:export\s+)?CLOUDFLARE_API_TOKEN\s*=\s*([^\r\n]+)", content, re.M)
if len(matches) != 1:
    raise SystemExit("Expected one Cloudflare token in the NAS environment file")
parts = shlex.split(matches[0], comments=True)
if len(parts) != 1 or not re.fullmatch(r"[A-Za-z0-9_-]+", parts[0]):
    raise SystemExit("Invalid Cloudflare token format")
Path(sys.argv[1]).write_text("dns_cloudflare_api_token = " + parts[0] + "\n")
PY

mount=(--mount "type=bind,src=$temp/cloudflare.ini,dst=/run/cloudflare.ini,readonly")
issue=(certonly --dns-cloudflare --dns-cloudflare-credentials /run/cloudflare.ini
  --dns-cloudflare-propagation-seconds 40 --non-interactive --agree-tos
  --register-unsafely-without-email --cert-name "$domain" -d "$domain")
if [[ $action == staging ]]; then
  docker run --rm "${mount[@]}" --tmpfs /etc/letsencrypt "$image" "${issue[@]}" --staging
  exit
fi

install -d -m 0700 "$certs"
mount+=(--mount "type=bind,src=$certs,dst=/etc/letsencrypt")
certificate="$certs/live/$domain/fullchain.pem"
if [[ $action == issue ]]; then
  docker run --rm "${mount[@]}" "$image" "${issue[@]}" --keep-until-expiring
else
  [[ -s $certificate ]]
  before=$(sha256sum "$certificate")
  docker run --rm "${mount[@]}" "$image" renew --non-interactive --cert-name "$domain"
  if [[ $(sha256sum "$certificate") != "$before" ]]; then
    docker exec nginx nginx -t
    docker exec nginx nginx -s reload
  fi
fi
openssl x509 -in "$certificate" -noout -checkend 86400
openssl verify -untrusted "$certs/live/$domain/chain.pem" -verify_hostname "$domain" "$certificate"
