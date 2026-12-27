#!/usr/bin/env bash
set -euo pipefail
APP=/var/www/bartardigital-api
RELEASE="$APP/releases/$(date +%Y%m%d%H%M%S)"
REPOSITORY="${REPOSITORY:?Set REPOSITORY}"
mkdir -p "$APP/releases" "$APP/shared/storage"
git clone --depth=1 --branch "${BRANCH:-main}" "$REPOSITORY" "$RELEASE"
ln -nfs "$APP/shared/.env" "$RELEASE/.env"
rm -rf "$RELEASE/storage"
ln -nfs "$APP/shared/storage" "$RELEASE/storage"
cd "$RELEASE"
composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader
php artisan migrate --force
php artisan storage:link || true
php artisan optimize
ln -nfs "$RELEASE" "$APP/current.new"
mv -Tf "$APP/current.new" "$APP/current"
sudo systemctl reload php8.2-fpm
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl restart bartardigital-api:*
find "$APP/releases" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n +6 | xargs -r rm -rf
curl --fail --silent https://api.bartardigital.com/api/v1/health >/dev/null
