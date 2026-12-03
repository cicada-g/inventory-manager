#!/bin/sh
# =============================================================================
# Inventory Manager · recorrido de la interfaz con un navegador real
# =============================================================================
# Arranca la API y el cliente, recorre las 33 rutas y deja las capturas en
# web/capturas. Necesita que la API este disponible en el puerto 3000.
#
#   sh web/scripts/recorrer_rutas.sh
# =============================================================================
set -eu

RAIZ=$(cd "$(dirname "$0")/../.." && pwd)
PUERTO_WEB=${PUERTO_WEB:-4173}

echo '1/3 · comprobando la API'
if ! curl -s --max-time 5 http://127.0.0.1:3000/api/v1/health > /dev/null; then
  echo 'La API no responde en el puerto 3000. Arrancala antes (task «API · desarrollo»).' >&2
  exit 1
fi

echo '2/3 · compilando el cliente'
npm run build --prefix "$RAIZ/web" > /dev/null

echo '3/3 · recorriendo las rutas'
cd "$RAIZ/web"
npx vite preview --port "$PUERTO_WEB" --host 127.0.0.1 > /tmp/im_web_preview.log 2>&1 &
PREVIEW=$!
sleep 5

node scripts/recorrer_rutas.mjs "http://127.0.0.1:$PUERTO_WEB"
RESULTADO=$?

kill "$PREVIEW" 2> /dev/null || true
echo 'Capturas en web/capturas/'
exit $RESULTADO
