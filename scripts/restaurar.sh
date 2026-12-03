#!/bin/sh
# =============================================================================
# Inventory Manager · restauracion de un respaldo (RNF-18)
# =============================================================================
# Un respaldo que nunca se ha restaurado no es un respaldo: este script se usa
# para comprobarlo periodicamente contra una base limpia.
#
#   sh scripts/restaurar.sh [archivo.sql.gz]
# =============================================================================
set -eu

ARCHIVO="${1:-}"
if [ -z "$ARCHIVO" ]; then
  ARCHIVO=$(ls -1t backups/inventory_manager_*.sql.gz 2>/dev/null | head -1 || true)
fi

if [ -z "$ARCHIVO" ] || [ ! -f "$ARCHIVO" ]; then
  echo "No se encontro ningun respaldo. Uso: sh scripts/restaurar.sh <archivo.sql.gz>" >&2
  exit 1
fi

echo "Restaurando: $ARCHIVO"

# La base destino se vacia antes de restaurar: se.restore sobre una base con
# datos deja restos que no corresponden al respaldo.
mysql -uroot -e "DROP DATABASE IF EXISTS inventory_manager_restore; CREATE DATABASE inventory_manager_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

gunzip -c "$ARCHIVO" | mysql -uroot --default-character-set=utf8mb4 inventory_manager_restore

echo "Restauracion completada en inventory_manager_restore"
echo "Verificacion:"
mysql -uroot -D inventory_manager_restore -e "SELECT COUNT(*) AS productos FROM producto; SELECT COUNT(*) AS movimientos FROM movimiento;"
