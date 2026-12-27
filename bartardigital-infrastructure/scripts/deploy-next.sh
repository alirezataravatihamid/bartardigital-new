#!/usr/bin/env bash
set -euo pipefail
APP_NAME="${APP_NAME:?Set APP_NAME}"
APP="/var/www/$APP_NAME"
RELEASE="$APP/releases/$(date +%Y%m%d%H%M%S)"
REPOSITORY="${REPOSITORY:?Set REPOSITORY}"
mkdir -p "$APP/releases"
git clone --depth=1 --branch "${BRANCH:-main}" "$REPOSITORY" "$RELEASE"
ln -nfs "$APP/shared/.env.production" "$RELEASE/.env.production"
cd "$RELEASE"
corepack enable
pnpm install --no-frozen-lockfile
if [ "$APP_NAME" = "bartardigital-panel" ]; then
  pnpm build:production:all
else
  pnpm build
fi
ln -nfs "$RELEASE" "$APP/current.new"
mv -Tf "$APP/current.new" "$APP/current"
pm2 startOrReload "$APP/current/ecosystem.config.cjs" --update-env
pm2 save
find "$APP/releases" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n +6 | xargs -r rm -rf
