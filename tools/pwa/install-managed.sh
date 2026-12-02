#!/usr/bin/env bash
# sudo bash install-managed.sh apply preview|live /path/to/private-config.json
# sudo bash install-managed.sh rollback|remove preview|live
set -euo pipefail
umask 077
action=${1:?missing action}
slot=${2:?missing slot}
case "$slot" in preview) port=8445; backend=19285 ;; live) port=8444; backend=19284 ;; *) exit 2 ;; esac
case "$action" in apply|remove|rollback) ;; *) exit 2 ;; esac
test "$(id -u)" = 0
dir="/etc/paseo-suite-managed/$slot"
unit="paseo-suite-managed-$slot"
sock="/run/$unit.sock"
mount=/_paseo/managed-hosts
proxy="unix:$sock"
host=$(tailscale status --json | jq -er '.Self.DNSName | rtrimstr(".")')
[[ $host =~ ^[a-z0-9.-]+\.ts\.net$ ]]
authority="$host:$port"
origin="https://$authority"
exec 9>"/run/lock/$unit.lock"
flock -x 9
state=$(tailscale serve status --json)
# Never replace another handler or provision credentials on a public port.
jq -e --arg h "$authority" --arg p "$port" --arg b "http://127.0.0.1:$backend" \
  --arg mount "$mount" --arg dest "$proxy" '
  .AllowFunnel[$h] != true and .TCP[$p].HTTPS == true and
  .Web[$h].Handlers["/"] == {"Proxy":$b} and
  (.Web[$h].Handlers[$mount] == null or .Web[$h].Handlers[$mount] == {"Proxy":$dest})
' <<<"$state" >/dev/null
route=$(jq -r --arg h "$authority" --arg m "$mount" '.Web[$h].Handlers[$m].Proxy // ""' <<<"$state")
service=/etc/systemd/system/$unit.service
socket_unit=/etc/systemd/system/$unit.socket
for file in "$service" "$socket_unit"; do
  if [[ -e $file ]]; then grep -Fxq '# Paseo Suite managed host enrollment' "$file"; fi
done
if [[ $action == remove ]]; then
  if [[ -n $route ]]; then tailscale serve --https="$port" --set-path="$mount" off >/dev/null; fi
  if [[ -f $socket_unit ]]; then systemctl disable --now "$unit.socket" >/dev/null; fi
  if [[ -f $service ]]; then systemctl stop "$unit.service"; fi
  rm -f "$service" "$socket_unit"
  systemctl daemon-reload
  if [[ -d $dir ]]; then
    rm -f "$dir/current" "$dir/previous"
    find "$dir" -mindepth 1 -maxdepth 1 -type d -name 'gen.????????' -exec rm -r -- {} +
    rmdir "$dir"
  fi
  exit 0
fi
install -d -m 0700 "$dir"
old=$(readlink "$dir/current" || :)
prev=$(readlink "$dir/previous" || :)
created=0
if [[ $action == apply ]]; then
  input=${3:?private config required}
  [[ -f $input && ! -L $input && $(stat -c '%a' -- "$input") =~ ^[46]00$ ]]
  src=$(cd "$(dirname "$0")" && pwd)
  gen=$(mktemp -d "$dir/gen.XXXXXXXX")
  created=1
  trap 'rm -rf -- "$gen"' EXIT
  install -m 0600 -- "$input" "$gen/managed.json"
  install -m 0600 "$src/managed-hosts.py" "$gen/server.py"
  python3 -IB "$gen/server.py" --check "$gen/managed.json" --origin "$origin" 2>/dev/null || {
    echo "Invalid provisioning configuration" >&2; exit 1;
  }
  target=${gen##*/}
else
  [[ $prev =~ ^gen\.[[:alnum:]]{8}$ && -s $dir/$prev/server.py ]]
  target=$prev
fi
point() {
  if [[ -z $2 ]]; then rm -f "$dir/$1"; return; fi
  ln -sfnT "$2" "$dir/$1.next"
  mv -Tf "$dir/$1.next" "$dir/$1"
}
had_service=0; had_socket=0; added_route=0
if [[ -e $service ]]; then had_service=1; fi
if [[ -e $socket_unit ]]; then had_socket=1; fi
restore() {
  code=$?
  trap - EXIT
  set +e
  if (( added_route )); then tailscale serve --https="$port" --set-path="$mount" off >/dev/null; fi
  point current "$old"
  point previous "$prev"
  if [[ -n $old ]]; then
    systemctl restart "$unit.service"
  else
    systemctl disable --now "$unit.socket" >/dev/null 2>&1
    systemctl stop "$unit.service" >/dev/null 2>&1
    if (( !had_service )); then rm -f "$service"; fi
    if (( !had_socket )); then rm -f "$socket_unit"; fi
    systemctl daemon-reload
  fi
  if (( created )); then rm -r -- "$gen"; fi
  exit "$code"
}
trap restore EXIT
if (( !had_socket )); then
  cat >"$socket_unit" <<EOF
# Paseo Suite managed host enrollment
[Unit]
Description=Paseo Suite managed device socket ($slot)
[Socket]
ListenStream=$sock
SocketUser=root
SocketGroup=root
SocketMode=0600
RemoveOnStop=yes
[Install]
WantedBy=sockets.target
EOF
fi
if (( !had_service )); then
  cat >"$service" <<EOF
# Paseo Suite managed host enrollment
[Unit]
Description=Paseo Suite managed device provisioning ($slot)
Requires=$unit.socket
After=$unit.socket
[Service]
DynamicUser=yes
LoadCredential=managed.json:$dir/current/managed.json
LoadCredential=server.py:$dir/current/server.py
ExecStart=/usr/bin/python3 -IB %d/server.py
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
RestrictAddressFamilies=AF_UNIX
UMask=0077
EOF
fi
point current "$target"
systemctl daemon-reload
systemctl enable --now "$unit.socket" >/dev/null
systemctl restart "$unit.service"
test "$(stat -c '%u:%g:%a' -- "$sock")" = '0:0:600'
# Probe service without identity headers and without requesting any host data.
test "$(curl --unix-socket "$sock" --max-time 6 -sS -o /dev/null -w '%{http_code}' -X POST http://localhost/)" = 403
if [[ -z $route ]]; then
  added_route=1
  tailscale serve --bg --https="$port" --set-path="$mount" "$proxy" >/dev/null
fi
tailscale serve status --json | jq -e --arg h "$authority" --arg m "$mount" --arg d "$proxy" \
  '.AllowFunnel[$h] != true and .Web[$h].Handlers[$m] == {"Proxy":$d}' >/dev/null
test "$(curl --max-time 8 -sS -o /dev/null -w '%{http_code}' -X POST "$origin$mount")" = 403
point previous "$old"
trap - EXIT
# Retain only the current and previous credential generations in this slot.
find "$dir" -mindepth 1 -maxdepth 1 -type d -name 'gen.????????' \
  ! -name "$target" ! -name "$old" -exec rm -r -- {} +
echo "Managed provisioning installed ($slot)."
