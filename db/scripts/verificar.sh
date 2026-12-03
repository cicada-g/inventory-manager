#!/bin/sh
# =============================================================================
# Inventory Manager · verificacion de integridad de los datos
# =============================================================================
# Ejecuta las comprobaciones sobre la base de desarrollo y resume el resultado.
#
#   sh db/scripts/verificar.sh [nombre_base]
# =============================================================================
set -eu

RAIZ=$(cd "$(dirname "$0")/../.." && pwd)
BASE=${1:-inventory_manager}
MYSQL=${MYSQL:-mysql}

echo "Verificando la integridad de '$BASE'..."

if ! command -v "$MYSQL" > /dev/null 2>&1; then
  echo "No se encontro el cliente 'mysql'. Instala mysql-client o define MYSQL." >&2
  exit 1
fi

SALIDA=$($MYSQL -uroot --default-character-set=utf8mb4 -D "$BASE" -t < "$RAIZ/db/scripts/verificar_datos.sql" 2>&1 || true)

echo "$SALIDA" | grep -E '\| (OK|FALLA)' || true

OK=$(echo "$SALIDA" | grep -cE '\| OK' || true)
FALLAS=$(echo "$SALIDA" | grep -cE '\| FALLA' || true)

echo ""
echo "Comprobaciones correctas: $OK"
echo "Comprobaciones fallidas: $FALLAS"

if [ "$FALLAS" -gt 0 ]; then
  echo "HAY FALLAS: revisa las comprobaciones marcadas arriba." >&2
  exit 1
fi

echo "Los datos cumplen todos los invariantes."
