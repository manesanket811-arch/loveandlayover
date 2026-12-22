#!/bin/bash
# Run a private TEST COPY of the website on an Amazon Linux 2023 or Amazon Linux 2 server.
#
#   sudo bash test-site.sh install          set it up on port 8080
#   sudo bash test-site.sh install 9090     ...or on another port
#   sudo bash test-site.sh update           fetch the latest pages from GitHub
#   sudo bash test-site.sh status           is it running?
#   sudo bash test-site.sh remove           take it all away again
#
# It runs as its own service with its own Nginx settings, so other sites on the server are not touched.
# The live site stays on GitHub Pages. The copy is hidden from search engines and doesn't count in analytics.
set -Eeuo pipefail
umask 022

REPO="https://github.com/manesanket811-arch/loveandlayover.git"
NAME="loveandlayover-test"
DIR="/opt/loveandlayover-test"
UNIT="/etc/systemd/system/loveandlayover-test.service"

say() { printf '\n%s\n' "$*"; }
die() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }

fetch() {
  if [ -d "$DIR/repo/.git" ]; then
    git -C "$DIR/repo" fetch --quiet --depth 1 origin main
    git -C "$DIR/repo" reset --quiet --hard FETCH_HEAD
  else
    git clone --quiet --depth 1 --filter=blob:none --sparse --branch main "$REPO" "$DIR/repo"
    git -C "$DIR/repo" sparse-checkout set site
  fi
  [ -s "$DIR/repo/site/index.html" ] || die "the pages didn't download properly."
  # Prepare the new copy next to the old one, then swap, so a failed update never breaks the site
  rm -rf "$DIR/www.new"
  cp -r "$DIR/repo/site" "$DIR/www.new"
  # Test visits must not count in the real statistics
  : > "$DIR/www.new/js/datadog.js"
  : > "$DIR/www.new/js/no-analytics.js"
  find "$DIR/www.new" -name '*.html' -exec sed -i 's#https://www.googletagmanager.com/gtag/js#/js/no-analytics.js#g' {} +
  chmod -R a+rX "$DIR/www.new"
  rm -rf "$DIR/www.old"
  if [ -d "$DIR/www" ]; then mv "$DIR/www" "$DIR/www.old"; fi
  mv "$DIR/www.new" "$DIR/www"
  rm -rf "$DIR/www.old"
}

write_config() {
  cat > "$DIR/nginx.conf" <<EOF
user nginx;
worker_processes auto;
pid /run/$NAME.pid;
error_log /var/log/$NAME.log warn;
events { worker_connections 512; }
http {
  include /etc/nginx/mime.types;
  default_type application/octet-stream;
  charset utf-8;
  access_log off;
  sendfile on;
  server_tokens off;
  absolute_redirect off;
  gzip on;
  gzip_types text/css application/javascript text/javascript application/json image/svg+xml application/xml text/xml;
  server {
    listen $1;
    server_name _;
    root $DIR/www;
    index index.html;
    add_header X-Robots-Tag "noindex, nofollow" always;
    add_header Cache-Control "no-cache" always;
    # Like GitHub Pages: /tools opens tools.html, and missing pages show 404.html
    location / { try_files \$uri \$uri.html \$uri/ =404; }
    location = /CNAME { return 404; }
    error_page 403 404 =404 /404.html;
  }
}
EOF
  cat > "$UNIT" <<EOF
[Unit]
Description=Love and Layovers test site
After=network.target

[Service]
ExecStartPre=/usr/sbin/nginx -t -q -c $DIR/nginx.conf
ExecStart=/usr/sbin/nginx -c $DIR/nginx.conf -g "daemon off;"
ExecReload=/bin/kill -HUP \$MAINPID
KillSignal=SIGQUIT
TimeoutStopSec=10
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF
}

# Amazon Linux 2 keeps Nginx in its "extras" list. On Amazon Linux 2023, yum is another name for dnf.
install_nginx() {
  if [ "$1" = amzn-2 ]; then amazon-linux-extras enable nginx1 >/dev/null; yum clean -q metadata >/dev/null; fi
  yum install -y -q nginx >/dev/null
}

public_ip() {
  local t
  t=$(curl -s -m 2 -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' 2>/dev/null || true)
  curl -sf -m 2 -H "X-aws-ec2-metadata-token: $t" http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true
}

check() { # wait up to 10 seconds for the homepage
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if curl -sf -m 3 "http://127.0.0.1:$1/" 2>/dev/null | grep -q '</html>'; then return 0; fi
    sleep 1
  done
  return 1
}

install_site() {
  local port="${1:-8080}" ip os
  if ! [[ "$port" =~ ^[0-9]{2,5}$ ]] || [ "$port" -gt 65535 ]; then die "'$port' isn't a valid port. Try 8080."; fi
  # shellcheck disable=SC1091
  os=$( . /etc/os-release; echo "${ID:-}-${VERSION_ID:-}" )
  case "$os" in amzn-2023|amzn-2) ;; *) die "this script is written for Amazon Linux 2023 and Amazon Linux 2." ;; esac
  [ ! -e "$DIR" ] || die "it's already installed. Use 'update', or 'remove' first to start again."
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then die "port $port is already in use. Pick another, for example: install 9090"; fi

  say "1/4 Installing Nginx and Git (if missing)..."
  mkdir -p "$DIR"
  trap 'printf "\nThe install did not finish. Clean up with: sudo bash %s remove   then try again.\n" "$0" >&2' ERR
  if ! command -v nginx >/dev/null; then install_nginx "$os"; touch "$DIR/added-nginx"; fi
  if ! command -v git >/dev/null; then yum install -y -q git-core >/dev/null; touch "$DIR/added-git"; fi

  say "2/4 Downloading the site (about 60 MB)..."
  fetch
  say "3/4 Starting the test site..."
  echo "$port" > "$DIR/port"
  write_config "$port"
  systemctl daemon-reload
  systemctl enable --quiet --now "$NAME"
  say "4/4 Checking it..."
  check "$port" || die "it installed but isn't answering. See: sudo journalctl -u $NAME -n 30"
  trap - ERR

  ip=$(public_ip)
  say "Done. The test site is running on port $port."
  cat <<EOF

Last step, in the AWS console:
  EC2 > Instances > your server > Security > click the security group > Edit inbound rules > Add rule
  Type: Custom TCP    Port: $port    Source: My IP

Then open:  http://${ip:-YOUR-SERVER-IP}:$port

Choose "My IP", not "Anywhere", so only you can open the test copy.
EOF
}

update_site() {
  [ -f "$DIR/port" ] || die "the test site isn't installed yet. Run 'install' first."
  say "Fetching the latest pages..."
  fetch
  check "$(cat "$DIR/port")" || die "the pages updated but the site isn't answering. See: sudo journalctl -u $NAME -n 30"
  say "Updated. The test site has the latest pages."
}

remove_site() {
  if [ ! -e "$DIR" ] && [ ! -e "$UNIT" ]; then say "Nothing to remove."; return; fi
  local extra=""
  if [ -f "$DIR/added-nginx" ]; then extra="nginx nginx-core"; fi
  if [ -f "$DIR/added-git" ]; then extra="${extra:+$extra }git-core"; fi
  systemctl disable --quiet --now "$NAME" 2>/dev/null || true
  rm -f "$UNIT" "/var/log/loveandlayover-test.log"
  systemctl daemon-reload
  rm -rf "/opt/loveandlayover-test"
  say "Removed the test site. Nothing else on the server was changed."
  if [ -n "$extra" ]; then
    echo "This script had installed: $extra. If nothing else uses it now, remove it with:"
    echo "  sudo yum remove $extra"
  fi
  echo "Remember to delete the inbound rule from the security group too."
}

[ "$(id -u)" = 0 ] || die "please run it with sudo."
case "${1:-}" in
  install) install_site "${2:-}" ;;
  update) update_site ;;
  status) systemctl status "$NAME" --no-pager || true ;;
  remove) remove_site ;;
  *) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
