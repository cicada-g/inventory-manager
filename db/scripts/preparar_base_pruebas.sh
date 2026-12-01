#!/bin/sh
# =============================================================================
# Inventory Manager · prepara la base de datos de pruebas
# =============================================================================
# Crea el usuario de la aplicacion, la base inventory_manager_test y la carga
# con el esquema y los datos de prueba. Es idempotente: se puede repetir.
#
#   sh db/scripts/preparar_base_pruebas.sh
# =============================================================================
set -eu

USUARIO_APP="${DB_USER:-inventory_app}"
CLAVE_APP="${DB_PASSWORD:-CambiarEstaClave}"
BD_PRUEBAS="${DB_NAME_TEST:-inventory_manager_test}"
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"

echo "1/5 · usuario de aplicacion: $USUARIO_APP"
mysql -uroot -e "CREATE USER IF NOT EXISTS '$USUARIO_APP'@'%' IDENTIFIED BY '$CLAVE_APP';"
mysql -uroot -e "GRANT ALL PRIVILEGES ON inventory_manager.* TO '$USUARIO_APP'@'%';"
mysql -uroot -e "GRANT ALL PRIVILEGES ON \`$BD_PRUEBAS\`.* TO '$USUARIO_APP'@'%';"
mysql -uroot -e "FLUSH PRIVILEGES;"

echo "2/5 · base de datos: $BD_PRUEBAS"
mysql -uroot -e "CREATE DATABASE IF NOT EXISTS \`$BD_PRUEBAS\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

echo "3/5 · esquema (21 tablas)"
mysql -uroot --default-character-set=utf8mb4 "$BD_PRUEBAS" < "$RAIZ/db/inventory_manager_schema.sql"

echo "4/5 · datos de prueba"
mysql -uroot --default-character-set=utf8mb4 "$BD_PRUEBAS" < "$RAIZ/db/seed.sql"

echo "5/5 · verificacion de integridad"
mysql -uroot --default-character-set=utf8mb4 "$BD_PRUEBAS" < "$RAIZ/db/scripts/verificar_datos.sql" | grep -E '\| (OK|FALLA)' || true

echo "Listo. Para ejecutar las pruebas:"
echo "  cd api && npm run test:e2e"
