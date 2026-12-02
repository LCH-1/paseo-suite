#!/usr/bin/env bash
# Run on the NAS, next to nginx.conf.in. Release directories contain only the web export.
set -euo pipefail
action=${1:?usage: serve-tailnet.sh preview|live|close-preview RELEASE}
slot=$action
if [[ $action == close-preview ]]; then slot=preview; fi
release=${2:?missing release name}
[[ $release =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ ]] || exit 2
site=${PASEO_PWA_SITE:-"$HOME/.local/share/paseo-suite-pwa"}
case "$slot" in
  preview) local_port=19285; tls_port=8445 ;;
  live)    local_port=19284; tls_port=8444 ;;
  *) exit 2 ;;
esac
dist="$site/releases/$release"
test -s "$dist/index.html"
test -s "$dist/manifest.json"
test -d "$dist/_expo"
test -z "$(find "$dist" -type l -print -quit)"
mkdir -p "$site/$slot"
exec 9>"$site/deploy.lock"
flock -x 9
if [[ $slot == live && $(readlink "$site/preview/current" || :) != "../releases/$release" ]]; then
  echo "Verify this release on the preview endpoint first." >&2
  exit 1
fi
dns_name=$(tailscale status --json | jq -er '.Self.DNSName | rtrimstr(".")')
[[ $dns_name =~ ^[a-zA-Z0-9.-]+\.ts\.net$ ]]
authority="$dns_name:$tls_port"
backend="http://127.0.0.1:$local_port"
serve_state=$(tailscale serve status --json)
jq -e --arg p "$tls_port" --arg h "$authority" --arg b "$backend" \
  --arg managed "unix:/run/paseo-suite-managed-$slot.sock" '
  (.AllowFunnel[$h] != true) and
  ((.TCP[$p] == null and .Web[$h] == null) or
  (.TCP[$p].HTTPS == true and
    (.Web[$h].Handlers as $routes |
      $routes == {"/": {"Proxy": $b}} or
      $routes == {"/": {"Proxy": $b}, "/_paseo/managed-hosts": {"Proxy": $managed}})))
' <<<"$serve_state" >/dev/null || { echo "Tailscale port already assigned" >&2; exit 1; }
container="paseo-suite-pwa-$slot"
if [[ $action == close-preview ]]; then
  if jq -e --arg h "$authority" '.Web[$h].Handlers["/_paseo/managed-hosts"] != null' <<<"$serve_state" >/dev/null; then
    echo "Remove the private managed preview endpoint before closing preview." >&2
    exit 1
  fi
  test "$(readlink "$site/live/current")" = "../releases/$release"
  test "$(readlink "$site/preview/current")" = "../releases/$release"
  test "$(docker inspect -f '{{index .Config.Labels "paseo-suite.pwa.slot"}}' "$container")" = preview
  if jq -e --arg h "$authority" '.Web[$h] != null' <<<"$serve_state" >/dev/null; then
    sudo -n tailscale serve --https="$tls_port" "$backend" off
  fi
  docker stop "$container" >/dev/null
  docker rm "$container" >/dev/null
  rm -f "$site/preview/verified"
  exit 0
fi
resolver=$(awk '$1 == "nameserver" && $2 ~ /^[0-9.]+$/ {print $2;exit}' /etc/resolv.conf)
test -n "$resolver"
image=${PASEO_PWA_NGINX_IMAGE:-nginx:1.27-alpine}
image_id=$(docker image inspect --format '{{.Id}}' "$image")
if [[ $slot == live ]]; then
  test "$(cat "$site/preview/verified")" = "$release $image_id"
fi
conf="$site/$slot/nginx.conf"
sed -e "s/__SLOT__/$slot/g" -e "s/__LOCAL_PORT__/$local_port/g" \
    -e "s/__AUTHORITY__/$authority/g" -e "s/__DNS__/$resolver/g" \
    "$(dirname "$0")/nginx.conf.in" >"$conf.next"
runtime=(--network host --read-only --user 65534:65534 --cap-drop ALL
         --security-opt no-new-privileges --tmpfs /tmp:rw,noexec,nosuid
         --volume "$site:/site:ro" --entrypoint nginx)
docker run --rm "${runtime[@]}" "$image_id" -t -c "/site/$slot/nginx.conf.next"
existed=0
running=false
if config=$(docker container inspect "$container" 2>/dev/null); then
  existed=1
  jq -e --arg slot "$slot" --arg img "$image_id" --arg site "$site" '.[0] |
    .Config.Labels["paseo-suite.pwa.slot"] == $slot and .Image == $img and
    .HostConfig.NetworkMode == "host" and .HostConfig.ReadonlyRootfs and
    .Config.User == "65534:65534" and .Path == "nginx" and
    .Args == ["-c", ("/site/" + $slot + "/nginx.conf"), "-g", "daemon off;"] and
    any(.Mounts[]; .Source == $site and .Destination == "/site" and (.RW|not))
  ' <<<"$config" >/dev/null || { echo "Unexpected PWA container configuration" >&2; exit 1; }
  running=$(jq -r '.[0].State.Running' <<<"$config")
fi
old=$(readlink "$site/$slot/current" || :)
previous=$(readlink "$site/$slot/previous" || :)
point_to() {
  if [[ -z $1 ]]; then rm -f "$site/$slot/$2"; return; fi
  ln -sfnT "$1" "$site/$slot/$2.next"
  mv -Tf "$site/$slot/$2.next" "$site/$slot/$2"
}
reload=1
had_conf=0
if [[ -e $conf ]]; then
  had_conf=1
  cp "$conf" "$conf.previous"
  if cmp -s "$conf" "$conf.next"; then reload=0; fi
fi
new_serve=0
restore() {
  local code=$?
  trap - EXIT
  set +e
  if [[ $new_serve == 1 ]]; then
    sudo -n tailscale serve --https="$tls_port" "$backend" off
  fi
  point_to "$old" current
  point_to "$previous" previous
  if [[ $had_conf == 1 ]]; then
    cp "$conf.previous" "$conf"
  else
    rm -f "$conf"
  fi
  if [[ $existed == 0 ]]; then
    if [[ $(docker inspect -f '{{index .Config.Labels "paseo-suite.pwa.slot"}}' "$container" 2>/dev/null) == "$slot" ]]; then
      docker rm -f "$container" >/dev/null
    fi
  elif [[ $running == false ]]; then
    docker stop "$container" >/dev/null
  elif [[ $reload == 1 && $had_conf == 1 ]]; then
    docker exec "$container" nginx -c "/site/$slot/nginx.conf" -s reload
  fi
  exit "$code"
}
trap restore EXIT
if [[ -n $old && $old != "../releases/$release" ]]; then point_to "$old" previous; fi
point_to "../releases/$release" current
mv "$conf.next" "$conf"
if [[ $existed == 1 ]]; then
  docker start "$container" >/dev/null
  if [[ $reload == 1 ]]; then
    docker exec "$container" nginx -c "/site/$slot/nginx.conf" -s reload
  fi
else
  docker run -d --name "$container" --label "paseo-suite.pwa.slot=$slot" \
    --restart unless-stopped "${runtime[@]}" "$image_id" -c "/site/$slot/nginx.conf" -g 'daemon off;' >/dev/null
fi
curl --retry 5 --retry-connrefused -fsS "$backend/index.html" | cmp - "$dist/index.html"
if ! jq -e --arg h "$authority" '.Web[$h] != null' <<<"$serve_state" >/dev/null; then
  new_serve=1
  sudo -n tailscale serve --bg --https="$tls_port" "$backend"
fi
tailscale serve status --json | jq -e --arg h "$authority" --arg b "$backend" \
  '.Web[$h].Handlers["/"].Proxy == $b and .AllowFunnel[$h] != true' >/dev/null
curl --retry 3 --max-time 15 -fsS "https://$authority/index.html" | cmp - "$dist/index.html"
printf '%s %s\n' "$release" "$image_id" > "$site/$slot/verified.next"
mv "$site/$slot/verified.next" "$site/$slot/verified"
trap - EXIT
echo "https://$authority/"
