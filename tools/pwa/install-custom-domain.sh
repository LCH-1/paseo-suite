#!/usr/bin/env bash
set -euo pipefail
umask 077
action=${1:?expected apply, publish or rollback}
domain=paseo.ade.ee
unit=paseo-suite-domain
base=/etc/paseo-suite-domain
systemd=/etc/systemd/system
nginx=/home/ubuntu/servers/nginx
sockets="$nginx/conf.d/includes/paseo-private"
site="$nginx/conf.d/sites/paseo-private.conf"
dns=immich-tailnet-dns.service
dns_dropin="$systemd/$dns.d/60-paseo-domain.conf"
marker='# Paseo Suite private custom domain'
credential=/etc/paseo-suite-managed/live/current/managed.json
[[ $(id -u) == 0 && $(realpath "$(dirname "$0")") == "$base" ]]
cd "$base"
exec 9>"/run/lock/$unit.lock"
flock -x 9

state=$(tailscale status --json)
address=$(tailscale ip -4)
authority=$(jq -er '.Self.DNSName | rtrimstr(".")' <<<"$state"):8444
[[ $address =~ ^100\.[0-9.]+$ && $authority =~ ^[a-z0-9.-]+\.ts\.net:8444$ ]]

same_owner() {
  if [[ -e $1 ]]; then [[ -f $1 && ! -L $1 ]] && grep -Fxq "$marker" "$1"; fi
}

probe() {
  curl --silent --show-error --max-time 6 --output /dev/null --write-out '%{http_code}' \
    --resolve "$domain:443:$1" "https://$domain${2:-/}"
}

remove_dns() {
  if [[ -f $dns_dropin ]]; then
    same_owner "$dns_dropin"
    python3 -IB custom-domain-dns.py remove "$address"
    rm -- "$dns_dropin"
    systemctl daemon-reload
    systemctl restart "$dns"
  fi
}

case "$action" in
  publish)
    [[ $(probe "$address") == 200 && $(probe 127.0.0.1) == 403 ]]
    same_owner "$dns_dropin"
    if [[ ! -e $dns_dropin ]]; then
      # Preserve the installed resolver settings and the other host records.
      mapfile -t entries < <(systemctl cat "$dns" | sed -n 's/^ExecStart=\(\/usr\/sbin\/dnsmasq .*\)$/\1/p')
      [[ ${#entries[@]} == 1 && ${entries[0]} == *"--listen-address=$address "* ]]
      [[ ${entries[0]} == *"--host-record=im.ade.ee,$address,"* ]]
      [[ ${entries[0]} == *"--host-record=and.ade.ee,$address,"* && ${entries[0]} != *"$domain"* ]]
      /usr/sbin/dnsmasq --test --conf-file=/dev/null --local="/$domain/" --host-record="$domain,$address,60"
      install -d -m 0755 "$systemd/$dns.d"
      printf '%s\n[Service]\nExecStart=\nExecStart=%s --local=/%s/ --host-record=%s,%s,60\n' \
        "$marker" "${entries[0]}" "$domain" "$domain" "$address" >"$dns_dropin"
      restore_resolver() {
        code=$?
        if ((code != 0)); then
          rm -f -- "$dns_dropin"
          systemctl daemon-reload
          systemctl restart "$dns"
        fi
      }
      trap restore_resolver EXIT
      systemctl daemon-reload
      systemctl restart "$dns"
      for name in im.ade.ee and.ade.ee "$domain"; do
        result=
        for attempt in {1..10}; do
          result=$(dig +short +time=1 +tries=1 "@$address" "$name" A || :)
          [[ $result == "$address" ]] && break
          sleep 0.25
        done
        if [[ $result != "$address" ]]; then
          echo "The private DNS resolver did not answer for $name" >&2
          exit 1
        fi
      done
      trap - EXIT
    fi
    [[ $(dig +short +time=2 +tries=2 "@$address" "$domain" A) == "$address" ]]
    python3 -IB custom-domain-dns.py publish "$address"
    exit
    ;;
  rollback)
    same_owner "$site"
    remove_dns
    if [[ -f $site ]]; then
      rm -- "$site"
      docker exec nginx nginx -t
      docker exec nginx nginx -s reload
    fi
    for service in "$unit-cert.timer" "$unit-web.socket" "$unit-managed.socket"; do
      if [[ -f $systemd/$service ]]; then
        same_owner "$systemd/$service"
        systemctl disable --now "$service"
      fi
    done
    for service in "$unit-web.service" "$unit-managed.service"; do
      if [[ -f $systemd/$service ]]; then
        same_owner "$systemd/$service"
        systemctl stop "$service"
      fi
    done
    exit
    ;;
  apply) ;;
  *) exit 2 ;;
esac

systemctl is-active --quiet immich-tailnet-https-guard.service
iptables -w -t raw -C PREROUTING ! -i tailscale0 -s 100.64.0.0/10 -p tcp --dport 443 \
  -m addrtype --dst-type LOCAL -j DROP
iptables -w -t mangle -C POSTROUTING -s 100.64.0.0/10 -p tcp --dport 443 \
  -m conntrack --ctdir ORIGINAL --ctorigdst "$address" --ctorigdstport 443 \
  -m mark --mark 0x40000/0xff0000 -j MARK --set-xmark 0x0/0x40000
[[ -z $(docker inspect -f '{{.HostConfig.UsernsMode}}' nginx) ]]
[[ $(docker info --format '{{json .SecurityOptions}}') != *userns* ]]
uid=$(docker exec nginx id -u nginx)
gid=$(docker exec nginx id -g nginx)
[[ $uid =~ ^[1-9][0-9]*$ && $gid =~ ^[1-9][0-9]*$ ]]
[[ -s $credential ]]
python3 -IB managed-hosts.py --check "$credential" --origin "https://$authority"
same_owner "$site"
if [[ -f $site ]]; then
  echo "The custom domain is already installed. Check its live health before publishing."
  exit
fi

stage=$(mktemp -d)
trap 'rm -f -- "$stage/nginx.conf" "$stage/site.conf"; rmdir -- "$stage"' EXIT
sed "s/__LEGACY_AUTHORITY__/$authority/g" custom-domain.conf.in >"$stage/site.conf"
printf 'events {}\nhttp { include /etc/nginx/paseo-site.conf; }\n' >"$stage/nginx.conf"
image=$(docker inspect -f '{{.Image}}' nginx)
docker run --rm --network none --entrypoint nginx \
  --mount "type=bind,src=$stage/nginx.conf,dst=/etc/nginx/nginx.conf,readonly" \
  --mount "type=bind,src=$stage/site.conf,dst=/etc/nginx/paseo-site.conf,readonly" \
  --mount "type=bind,src=$nginx/cert,dst=/etc/letsencrypt,readonly" "$image" -t
rm -- "$stage/nginx.conf"
trap - EXIT

for name in web.socket web.service managed.socket managed.service cert.service cert.timer; do
  same_owner "$systemd/$unit-$name"
done
install -d -m 0710 -o root -g "$gid" "$sockets"
for kind in web managed; do
  cat >"$systemd/$unit-$kind.socket" <<EOF
$marker
[Unit]
Description=Paseo private $kind socket
[Socket]
ListenStream=$sockets/$kind.sock
SocketUser=root
SocketGroup=$gid
SocketMode=0660
RemoveOnStop=yes
[Install]
WantedBy=sockets.target
EOF
done
cat >"$systemd/$unit-web.service" <<EOF
$marker
[Unit]
Description=Paseo private web socket proxy
After=$unit-web.socket
Requires=$unit-web.socket
[Service]
DynamicUser=yes
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
RestrictAddressFamilies=AF_UNIX AF_INET
ExecStart=/usr/lib/systemd/systemd-socket-proxyd --exit-idle-time=75s 127.0.0.1:19284
EOF
cat >"$systemd/$unit-managed.service" <<EOF
$marker
[Unit]
Description=Paseo custom domain device enrollment
After=$unit-managed.socket
Requires=$unit-managed.socket
[Service]
DynamicUser=yes
LoadCredential=managed.json:$credential
LoadCredential=server.py:$base/managed-hosts.py
ExecStart=/usr/bin/python3 -IB %d/server.py --custom-proxy-uid $uid
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
RestrictAddressFamilies=AF_UNIX
UMask=0077
EOF
cat >"$systemd/$unit-cert.service" <<EOF
$marker
[Unit]
Description=Renew the Paseo private web domain certificate
Wants=network-online.target
After=network-online.target docker.service
[Service]
Type=oneshot
ExecStart=/bin/bash $base/custom-domain-cert.sh renew
EOF
cat >"$systemd/$unit-cert.timer" <<EOF
$marker
[Unit]
Description=Paseo custom-domain certificate renewal schedule
[Timer]
OnCalendar=daily
RandomizedDelaySec=45m
Persistent=yes
[Install]
WantedBy=timers.target
EOF

restore_site() {
  code=$?
  trap - EXIT
  rm -f -- "$stage/site.conf"
  rmdir -- "$stage"
  if ((code != 0)); then
    if [[ -f $site ]]; then
      rm -- "$site"
      docker exec nginx nginx -t && docker exec nginx nginx -s reload
    fi
    systemctl disable --now "$unit-web.socket" "$unit-managed.socket" "$unit-cert.timer"
    systemctl stop "$unit-web.service" "$unit-managed.service"
  fi
  exit "$code"
}
trap restore_site EXIT
systemd-analyze verify "$systemd/$unit-web.service" "$systemd/$unit-managed.service" "$systemd/$unit-cert.timer"
systemctl daemon-reload
systemctl enable --now "$unit-web.socket" "$unit-managed.socket"
for kind in web managed; do
  [[ $(stat -c '%u:%g:%a' "$sockets/$kind.sock") == "0:$gid:660" ]]
done
install -m 0644 "$stage/site.conf" "$site"
docker exec nginx nginx -t
docker exec nginx nginx -s reload
for attempt in {1..5}; do
  if [[ $(probe "$address") == 200 && $(probe 127.0.0.1) == 403 ]]; then break; fi
  sleep 1
done
[[ $(probe "$address") == 200 && $(probe 127.0.0.1) == 403 ]]
systemctl enable --now "$unit-cert.timer"
echo "Custom HTTPS endpoint verified. The private DNS route can now be published."
