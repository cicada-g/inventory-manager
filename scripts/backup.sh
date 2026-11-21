#!/bin/sh
# Copia de seguridad diaria con retención (RNF-18, SDD §3.5)
set -eu
RETENTION="${BACKUP_RETENTION_DAYS:-30}"
STAMP="$(date +%Y%m%d_%H%M%S)"
OUT="/backups/inventory_manager_${STAMP}.sql.gz"

mysqldump \
  --host="${DB_HOST:-db}" \
  --user="${DB_USER:-inventory_app}" \
  --password="${DB_PASSWORD:-cambiar_esta_clave}" \
  --single-transaction \
  --routines --triggers --events \
  --set-gtid-purged=OFF \
  inventory_manager | gzip -9 > "$OUT"

# retención: borrar respaldos con más de RETENTION días
find /backups -name 'inventory_manager_*.sql.gz' -type f -mtime "+${RETENTION}" -delete

echo "Respaldo generado: $OUT"
