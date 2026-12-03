#!/bin/sh
# =============================================================================
# Inventory Manager · preparacion del entorno de desarrollo
# =============================================================================
# Un solo comando deja el proyecto listo para abrirlo en VS Code y ejecutarlo:
#
#   sh scripts/preparar_entorno.sh
#
# Comprueba las herramientas, crea la base de datos, carga el esquema y los
# datos de prueba, y instala las dependencias de la API y del cliente.
# =============================================================================
set -eu

RAIZ=$(cd "$(dirname "$0")/.." && pwd)
cd "$RAIZ"

BASE=${DB_NAME:-inventory_manager}
CLAVE_APP=${DB_PASSWORD:-CambiarEstaClave}

echo '==============================================================='
echo ' Inventory Manager · preparacion del entorno'
echo '==============================================================='

echo '1/6 · comprobando herramientas'
for comando in node npm mysql; do
  if ! command -v "$comando" > /dev/null 2>&1; then
    echo "  FALTA: $comando" >&2
    echo "  Instalalo antes de continuar." >&2
    exit 1
  fi
done
echo "  node $(node -v)  ·  npm $(npm -v)  ·  mysql $(mysql --version | sed 's/.*Distrib \(.*\),.*/\1/')"

echo '2/6 · archivo de configuracion'
if [ ! -f .env ]; then
  cp .env.example .env
  echo '  Se creo .env a partir de .env.example'
  echo '  IMPORTANTE: cambia DB_PASSWORD y SESSION_SECRET antes de publicar el proyecto.'
else
  echo '  .env ya existe: no se toca'
fi

echo '3/6 · base de datos'
mysql -uroot -e "CREATE DATABASE IF NOT EXISTS \`$BASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -uroot -e "CREATE USER IF NOT EXISTS 'inventory_app'@'%' IDENTIFIED BY '$CLAVE_APP';"
mysql -uroot -e "GRANT ALL PRIVILEGES ON \`$BASE\`.* TO 'inventory_app'@'%'; FLUSH PRIVILEGES;"
echo "  base '$BASE' lista"

echo '4/6 · esquema (21 tablas)'
mysql -uroot --default-character-set=utf8mb4 "$BASE" < db/inventory_manager_schema.sql
echo '  esquema cargado'

echo '5/6 · datos de prueba'
mysql -uroot --default-character-set=utf8mb4 "$BASE" < db/seed.sql
echo '  datos cargados'

echo '6/6 · dependencias de la API y del cliente'
# Se usa 'npm install' y no 'npm ci': 'npm ci' borra node_modules antes de
# reinstalar y, si la API esta corriendo, falla con EBUSY al desenlazar el
# binding nativo de bcrypt. 'npm install' es incremental y no rompe lo que
# ya funciona.
if npm install --prefix api --no-audit --no-fund > /dev/null 2>&1; then
  echo '  api: ok'
else
  echo '  api: FALLO al instalar dependencias (mira el error de npm arriba)' >&2
  exit 1
fi

if npm install --prefix web --no-audit --no-fund > /dev/null 2>&1; then
  echo '  web: ok'
else
  echo '  web: FALLO al instalar dependencias (mira el error de npm arriba)' >&2
  exit 1
fi

echo ''
echo '==============================================================='
echo ' Listo. Para arrancar el proyecto:'
echo ''
echo '   Terminal 1 (API):   npm run start:dev --prefix api'
echo '   Terminal 2 (web):   npm run dev --prefix web'
echo ''
echo '   Luego abre http://localhost:5173'
echo ''
echo '   En VS Code: Ctrl+Shift+P > Tasks: Run Task > «API · desarrollo»'
echo '==============================================================='
