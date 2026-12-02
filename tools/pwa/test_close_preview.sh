#!/usr/bin/env bash
set -euo pipefail
script=$(realpath "$(dirname "$0")/serve-tailnet.sh")
root=$(mktemp -d)
trap 'rm -rf -- "$root"' EXIT
export PASEO_PWA_SITE="$root/site" actions="$root/actions"
mkdir -p "$PASEO_PWA_SITE"/{preview,live,releases/candidate/_expo,releases/previous/_expo} "$root/bin"
for release in candidate previous; do
  echo html >"$PASEO_PWA_SITE/releases/$release/index.html"
  echo '{}' >"$PASEO_PWA_SITE/releases/$release/manifest.json"
done
ln -s ../releases/candidate "$PASEO_PWA_SITE/preview/current"
ln -s ../releases/previous "$PASEO_PWA_SITE/live/current"
cat >"$root/bin/tailscale" <<'MOCK'
#!/usr/bin/env bash
if [[ $1 == status ]]; then
  echo '{"Self":{"DNSName":"test.example.ts.net."}}'
else
  jq -n --argjson managed "${managed:-false}" '
    {TCP:{"8445":{HTTPS:true}},Web:{"test.example.ts.net:8445":{Handlers:{"/":{Proxy:"http://127.0.0.1:19285"}}}}}
    | if $managed then .Web["test.example.ts.net:8445"].Handlers["/_paseo/managed-hosts"] = {Proxy:"unix:/run/paseo-suite-managed-preview.sock"} else . end'
fi
MOCK
cat >"$root/bin/docker" <<'MOCK'
#!/usr/bin/env bash
if [[ "$1 $2 $3" == 'container inspect paseo-suite-pwa-preview' ]]; then
  jq -n --arg dir "$PASEO_PWA_SITE" --arg owner "${owner:-preview}" '
    [{Config:{Labels:{"paseo-suite.pwa.slot":$owner},User:"65534:65534"}, HostConfig:{NetworkMode:"host",ReadonlyRootfs:true},
    Path:"nginx", Args:["-c","/site/preview/nginx.conf","-g","daemon off;"],Mounts:[{Source:$dir,Destination:"/site",RW:false}]}]'
else echo "docker $*" >>"$actions"; fi
MOCK
cat >"$root/bin/sudo" <<'MOCK'
#!/usr/bin/env bash
echo "sudo $*" >>"$actions"
MOCK
chmod +x "$root"/bin/*
export PATH="$root/bin:$PATH"
for scenario in mismatch managed wrong-owner; do
  : >"$actions"
  case "$scenario" in
    mismatch) release=previous; export managed=false owner=preview ;;
    managed) release=candidate; export managed=true owner=preview ;;
    wrong-owner) release=candidate; export managed=false owner=other ;;
  esac
  if bash "$script" close-preview "$release"; then echo "Unexpected cleanup of $scenario" >&2; exit 1; fi
  test ! -s "$actions"
done
export managed=false owner=preview
bash "$script" close-preview candidate
diff -u - "$actions" <<'ACTIONS'
sudo -n tailscale serve --https=8445 http://127.0.0.1:19285 off
docker stop paseo-suite-pwa-preview
docker rm paseo-suite-pwa-preview
ACTIONS
test "$(readlink "$PASEO_PWA_SITE/live/current")" = ../releases/previous
echo "Preview cleanup checks passed"
