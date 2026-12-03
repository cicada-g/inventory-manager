# Informe de verificación local · Inventory Manager

**Fecha:** 2 de diciembre de 2026 · **Rama:** `main` (commit `839f1c3`)
**Objetivo:** preparar el entorno, verificar el proyecto completo y dejarlo ejecutándose.

---

## 1. Estado final: TODO EN VERDE

| Comprobación | Resultado |
| --- | --- |
| Compilación de la API (`npm run build --prefix api`) | 0 errores de TypeScript |
| Compilación del cliente (`npm run build --prefix web`) | 82 módulos, bundle 240,95 kB (69,74 kB gzip) |
| Pruebas de extremo a extremo de la API | **61/61** en verde (3 suites, 10,6 s) |
| Integridad de los datos (`db/scripts/verificar.sh`) | **25/25** comprobaciones OK, 0 fallas |
| Recorrido de la interfaz con Chromium real | **33/33** rutas correctas, 0 problemas |
| Vista móvil 360 px | sin desborde horizontal |
| Inicio de sesión real (`POST /auth/login`) | 200 + cookie `im_session`, negocio asignado |
| Proxy `/api` del cliente (Vite → API) | 200 en login y en health |

---

## 2. Servicios en marcha

| Servicio | Dirección | Estado |
| --- | --- | --- |
| Aplicación web | http://localhost:5173 | Vite en modo desarrollo |
| API REST | http://localhost:3000/api/v1 | NestJS en modo watch |
| Documentación Swagger | http://localhost:3000/api/docs | montada |
| Estado del servicio | http://localhost:3000/api/v1/health | `{"estado":"ok","baseDeDatos":true}` |
| MySQL 8.0 (Docker `im_db`) | 127.0.0.1:3307 | healthy |

Credenciales de la demo: `admin@elprogreso.co` / `Inventario2026*`
(para ver el cambio de rol: `vendedor@elprogreso.co` / `Inventario2026*`).

---

## 3. Adaptaciones que hubo que hacer en esta máquina

1. **Puerto de MySQL: 3307 en vez de 3306.** El puerto 3306 del host ya lo
   ocupa un MariaDB local y no se puede detener sinprivilegios de root. Por eso
   el contenedor expone `127.0.0.1:3307 -> 3306` mediante un override
   **fuera del repositorio** (`/tmp/im-override.yml`), y `.env` usa
   `DB_PORT=3307`. El `docker-compose.yml` del proyecto queda intacto.
2. **Base de datos en Docker.** El script `scripts/preparar_entorno.sh` asume
   un MySQL local con `root` sin contraseña; aquí el acceso a ese servidor
   exige clave que no se conoce, así que se usó el servicio `db` del propio
   `docker-compose.yml` (MySQL 8.0). El esquema de 21 tablas se carga solo
   por el init de Docker; el `seed.sql` se aplicó aparte.
3. **Archivo `.env`.** No venía en el paquete. Se creó a partir de
   `.env.example` con `DB_PASSWORD` y `SESSION_SECRET` nuevos, tanto en la
   raíz (canónico, el que usa la configuración de depuración de VS Code) como
   en `api/`, porque NestJS lee el `.env` del directorio de trabajo y al
   arrancar con `--prefix api` ese directorio es `api/`.
   Está en `.gitignore`: no se versiona.
4. **`bcrypt` no compilaba.** npm 12 bloquea los scripts de instalación por
   defecto, así que el módulo nativo no se descargaba y la API no arrancaba.
   Se resolvió con `npm rebuild bcrypt --foreground-scripts`; npm añadió a
   `api/package.json` el bloque `allowScripts` con `"bcrypt@5.1.1": true`.
   **Es el único archivo versionado que quedó modificado.** Si prefieres el
   repositorio intacto, basta con `git checkout api/package.json` (el binario
   ya instalado sigue funcionando).

---

## 4. Cómo volver a levantarlo desde cero

```bash
cd inventory-manager
docker compose -f docker-compose.yml -f /tmp/im-override.yml up -d db
npm run start:dev --prefix api      # terminal 1
npm run dev --prefix web            # terminal 2
```

Para las pruebas se usan las variables de la base de pruebas
(`inventory_manager_test`, creada con `db/scripts/preparar_base_pruebas.sh`):

```bash
DB_HOST=127.0.0.1 DB_PORT=3307 DB_NAME=inventory_manager_test \
DB_USER=inventory_app DB_PASSWORD=InventarioLocal2026 \
  npm run test:e2e --prefix api

PATH=/tmp/im-bin:$PATH sh db/scripts/verificar.sh
sh web/scripts/recorrer_rutas.sh
```

Detener todo: `docker compose -f docker-compose.yml -f /tmp/im-override.yml down`
y cerrar los procesos de `npm run start:dev --prefix api` y
`npm run dev --prefix web`.
