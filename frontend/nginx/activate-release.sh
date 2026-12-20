#!/usr/bin/env bash
set -euo pipefail
umask 022

release_id=${1:?Supply the CI run ID and attempt}
[[ $release_id =~ ^[0-9]+-[0-9]+$ ]]
web_root=/var/www/lmis
release="$web_root/releases/$release_id"
site=/etc/nginx/conf.d/lmis.conf
stock_site=/etc/nginx/sites-enabled/default

sudo -n install -d -m 0755 -o "$(id -u)" -g "$(id -g)" "$web_root" "$web_root/releases"
mkdir "$release"
tar --extract --gzip --file frontend-dist.tar.gz --directory "$release" --no-same-owner --no-same-permissions
test -s "$release/index.html"
chmod -R a+rX "$release"

# Prepare rollback before changing the old listener or the active release.
previous_release=$(readlink "$web_root/current" || true)
backup_dir=$(mktemp -d)
stock_target=
site_updated=false
release_updated=false
nginx_updated=false
legacy_stopped=false
legacy_running=$(docker ps -q \
  --filter label=com.docker.compose.project=lmis-app \
  --filter label=com.docker.compose.service=frontend)

rollback() {
  local result=$?
  trap - EXIT
  set +e
  if (( result != 0 )); then
    if "$release_updated"; then
      if [[ -n "$previous_release" ]]; then
        ln -sfn "$previous_release" "$web_root/current"
      else
        rm -f -- "$web_root/current"
      fi
    fi
    if "$site_updated"; then
      if [[ -f "$backup_dir/lmis.conf" ]]; then
        sudo -n install -m 0644 "$backup_dir/lmis.conf" "$site"
      else
        sudo -n rm -f -- "$site"
      fi
    fi
    if [[ -n "$stock_target" ]]; then
      sudo -n ln -sfn "$stock_target" "$stock_site"
    fi
    if "$legacy_stopped"; then
      if "$nginx_updated"; then sudo -n systemctl stop nginx; fi
      printf '%s\n' "$legacy_running" | xargs docker start
    elif "$nginx_updated"; then
      sudo -n nginx -t && sudo -n systemctl reload nginx
    fi
  fi
  rm -rf -- "$backup_dir"
  exit "$result"
}
trap rollback EXIT

if [[ -f "$site" ]]; then cp "$site" "$backup_dir/lmis.conf"; fi
if [[ -n "$legacy_running" ]]; then
  legacy_stopped=true
  printf '%s\n' "$legacy_running" | xargs docker stop
fi

if ! command -v nginx >/dev/null; then
  nginx_updated=true
  sudo -n apt-get update
  sudo -n env DEBIAN_FRONTEND=noninteractive apt-get install -y nginx
fi

# Disable Ubuntu's stock site only if it is still the stock symlink.
if [[ -L "$stock_site" && $(readlink -f "$stock_site") == /etc/nginx/sites-available/default ]]; then
  stock_target=$(readlink "$stock_site")
  sudo -n unlink "$stock_site"
fi

site_updated=true
sudo -n install -m 0644 frontend/nginx/app.conf "$site"
sudo -n nginx -t

ln -s "$release" "$web_root/.current-$release_id"
mv -Tf "$web_root/.current-$release_id" "$web_root/current"
release_updated=true
nginx_updated=true
sudo -n systemctl enable nginx
sudo -n systemctl reload-or-restart nginx
for attempt in {1..5}; do
  if curl --fail --silent --show-error --noproxy '*' --max-time 5 \
    http://127.0.0.1/ -o "$backup_dir/served-index.html" &&
    cmp -s "$release/index.html" "$backup_dir/served-index.html"; then
    break
  fi
  if (( attempt == 5 )); then
    echo "Host Nginx did not serve the new LMIS release." >&2
    exit 1
  fi
  sleep 1
done

# Retire only the former LMIS frontend, after host Nginx serves the new build.
trap - EXIT
rm -rf -- "$backup_dir"
legacy_containers=$(docker ps -aq \
  --filter label=com.docker.compose.project=lmis-app \
  --filter label=com.docker.compose.service=frontend)
if [[ -n "$legacy_containers" ]]; then
  printf '%s\n' "$legacy_containers" | xargs docker rm
fi
rm -- frontend-dist.tar.gz
printf 'Host Nginx is serving LMIS release %s\n' "$release_id"
