#!/usr/bin/env bash
set -euo pipefail
DEST="${BACKUP_DIR:-/var/backups/bartardigital}"
mkdir -p "$DEST"
FILE="$DEST/bartardigital-$(date +%Y%m%d-%H%M%S).sql.gz"
mysqldump --single-transaction --quick --routines --triggers "${DB_DATABASE:-bartardigital}" | gzip > "$FILE"
find "$DEST" -type f -name '*.sql.gz' -mtime +14 -delete
